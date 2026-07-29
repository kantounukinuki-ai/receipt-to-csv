import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:in_app_purchase/in_app_purchase.dart';
import '../config.dart';

// Apple IAP（サブスク）。購入フローを担当。
// ★エンタイトルメント（plan="paid"）の確定はサーバー側で行うのが正しい：
//   App Store Server Notifications V2 → バックエンド（Next route か Cloud Function）で
//   レシート検証し users/{uid}.plan を更新する（Stripe Webhook と同じ集約先）。
//   クライアントは購入を開始し、完了トランザクションを完了させるところまで。
class IapService extends ChangeNotifier {
  final InAppPurchase _iap = InAppPurchase.instance;
  StreamSubscription<List<PurchaseDetails>>? _sub;

  bool available = false;
  List<ProductDetails> products = [];
  bool purchasePending = false;
  String? lastError;

  Future<void> init() async {
    available = await _iap.isAvailable();
    if (!available) {
      notifyListeners();
      return;
    }
    _sub = _iap.purchaseStream.listen(
      _onPurchaseUpdated,
      onError: (Object e) {
        lastError = '$e';
        notifyListeners();
      },
    );
    final response = await _iap.queryProductDetails(AppConfig.productIds);
    products = response.productDetails;
    notifyListeners();
  }

  ProductDetails? _find(String id) {
    for (final p in products) {
      if (p.id == id) return p;
    }
    return null;
  }

  Future<void> buy(String productId) async {
    final product = _find(productId);
    if (product == null) {
      lastError = 'プロダクトが見つかりません（$productId）。App Store Connect の設定をご確認ください。';
      notifyListeners();
      return;
    }
    purchasePending = true;
    notifyListeners();
    final param = PurchaseParam(productDetails: product);
    // サブスクは buyNonConsumable を使用
    await _iap.buyNonConsumable(purchaseParam: param);
  }

  Future<void> restore() async {
    await _iap.restorePurchases();
  }

  Future<void> _onPurchaseUpdated(List<PurchaseDetails> purchases) async {
    for (final p in purchases) {
      switch (p.status) {
        case PurchaseStatus.pending:
          purchasePending = true;
          break;
        case PurchaseStatus.error:
          purchasePending = false;
          lastError = p.error?.message ?? '購入でエラーが発生しました。';
          break;
        case PurchaseStatus.purchased:
        case PurchaseStatus.restored:
          purchasePending = false;
          // TODO(サーバー): p.verificationData をバックエンドへ送り検証 →
          //   users/{uid}.plan = "paid" を更新（App Store Server Notifications でも可）。
          break;
        case PurchaseStatus.canceled:
          purchasePending = false;
          break;
      }
      if (p.pendingCompletePurchase) {
        await _iap.completePurchase(p);
      }
    }
    notifyListeners();
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }
}
