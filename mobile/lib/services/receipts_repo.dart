import 'package:cloud_firestore/cloud_firestore.dart';
import '../models/receipt.dart';

// users/{uid}/receipts の読み書き（Webと同一コレクション＝相互同期）。
class ReceiptsRepo {
  CollectionReference<Map<String, dynamic>> _col(String uid) =>
      FirebaseFirestore.instance.collection('users').doc(uid).collection('receipts');

  // 抽出結果をまとめて保存
  Future<void> saveAll(String uid, List<Receipt> receipts) async {
    final batch = FirebaseFirestore.instance.batch();
    for (final r in receipts) {
      final ref = _col(uid).doc();
      batch.set(ref, {
        ...r.toDocData(),
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }

  // 明細一覧の購読（日付降順）
  Stream<List<Receipt>> watch(String uid) {
    return _col(uid).orderBy('date', descending: true).snapshots().map(
          (snap) => snap.docs.map((d) => Receipt.fromDoc(d.id, d.data())).toList(),
        );
  }

  Future<void> update(String uid, Receipt r) async {
    if (r.docId == null) return;
    await _col(uid).doc(r.docId).update({
      ...r.toDocData(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> delete(String uid, String docId) async {
    await _col(uid).doc(docId).delete();
  }
}
