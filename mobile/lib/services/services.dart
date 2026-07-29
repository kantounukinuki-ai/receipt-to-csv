// サービスのシンプルなロケータ（外部の状態管理パッケージ不使用）。
// 画面側は ListenableBuilder / StreamBuilder で購読する。
import 'auth_service.dart';
import 'usage_service.dart';
import 'receipts_repo.dart';
import 'iap_service.dart';

export 'auth_service.dart';
export 'usage_service.dart';
export 'extract_api.dart' show ExtractApi, ExtractException;
export 'receipts_repo.dart';
export 'iap_service.dart';

final AuthService authService = AuthService();
final UsageService usageService = UsageService();
final ReceiptsRepo receiptsRepo = ReceiptsRepo();
final IapService iapService = IapService();
