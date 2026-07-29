import 'package:cloud_firestore/cloud_firestore.dart';
import '../config.dart';

// users/{uid} の利用状況（plan / usageThisMonth）を購読して残枠を計算する。
class Usage {
  final String plan; // "free" | "paid"
  final int usageThisMonth;

  const Usage({required this.plan, required this.usageThisMonth});

  bool get isPaid => plan == 'paid';
  int get limit => isPaid ? AppConfig.paidMonthlyLimit : AppConfig.freeMonthlyLimit;
  int get remaining {
    final r = limit - usageThisMonth;
    return r < 0 ? 0 : r;
  }

  static const Usage free = Usage(plan: 'free', usageThisMonth: 0);
}

class UsageService {
  Stream<Usage> watch(String uid) {
    return FirebaseFirestore.instance
        .collection('users')
        .doc(uid)
        .snapshots()
        .map((snap) {
      final d = snap.data();
      if (d == null) return Usage.free;
      final plan = d['plan'] == 'paid' ? 'paid' : 'free';
      final used = (d['usageThisMonth'] is num)
          ? (d['usageThisMonth'] as num).toInt()
          : 0;
      return Usage(plan: plan, usageThisMonth: used);
    });
  }
}
