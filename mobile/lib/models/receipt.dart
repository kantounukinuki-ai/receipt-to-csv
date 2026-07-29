// 領収書1件の抽出データ（Web版 ReceiptRow / Firestore ReceiptDoc と同じ意味）。
// 画像は保持しない。抽出後の構造化データのみ。
class Receipt {
  final String? docId; // Firestore上のID（保存済みのみ）
  String date; // YYYY-MM-DD
  int amount; // 税込総額
  String payee; // 支払先
  String account; // 勘定科目
  String registrationNumber; // 登録番号（Firestoreでは invoiceNumber）
  String taxRate; // "10%" / "8%" / "10%・8%" / "対象外" / ""
  int taxAmount; // 消費税額
  bool needsReview; // 要確認
  String status; // "draft" | "confirmed"

  Receipt({
    this.docId,
    required this.date,
    required this.amount,
    required this.payee,
    required this.account,
    required this.registrationNumber,
    required this.taxRate,
    required this.taxAmount,
    this.needsReview = false,
    this.status = 'draft',
  });

  // /api/extract のレスポンス行（camelCase, needsReview は配列）から生成
  factory Receipt.fromApi(Map<String, dynamic> j) {
    final review = j['needsReview'];
    return Receipt(
      date: (j['date'] ?? '') as String,
      amount: _toInt(j['amount']),
      payee: (j['payee'] ?? '') as String,
      account: (j['account'] ?? '') as String,
      registrationNumber: (j['registrationNumber'] ?? '') as String,
      taxRate: (j['taxRate'] ?? '') as String,
      taxAmount: _toInt(j['taxAmount']),
      needsReview: review is List ? review.isNotEmpty : (review == true),
      status: 'draft',
    );
  }

  // Firestore ドキュメント（invoiceNumber, needsReview:bool）から生成
  factory Receipt.fromDoc(String id, Map<String, dynamic> d) {
    return Receipt(
      docId: id,
      date: (d['date'] ?? '') as String,
      amount: _toInt(d['amount']),
      payee: (d['payee'] ?? '') as String,
      account: (d['account'] ?? '') as String,
      registrationNumber: (d['invoiceNumber'] ?? '') as String,
      taxRate: (d['taxRate'] ?? '') as String,
      taxAmount: _toInt(d['taxAmount']),
      needsReview: d['needsReview'] == true,
      status: (d['status'] == 'confirmed') ? 'confirmed' : 'draft',
    );
  }

  // Firestore 保存用（登録番号 → invoiceNumber）。createdAt/updatedAt は呼び出し側で付与。
  Map<String, dynamic> toDocData() => {
        'date': date,
        'amount': amount,
        'payee': payee,
        'account': account,
        'invoiceNumber': registrationNumber,
        'taxRate': taxRate,
        'taxAmount': taxAmount,
        'needsReview': needsReview,
        'status': status,
      };

  static int _toInt(dynamic v) {
    if (v is int) return v;
    if (v is double) return v.round();
    return int.tryParse('${v ?? ''}') ?? 0;
  }
}

// 勘定科目・税率の候補（Web版と同一）
const List<String> kAccountOptions = [
  '旅費交通費',
  '消耗品費',
  '会議費',
  '接待交際費',
  '通信費',
  '新聞図書費',
  '水道光熱費',
  '広告宣伝費',
  '福利厚生費',
  '雑費',
];

const List<String> kTaxRateOptions = ['10%', '8%', '10%・8%', '対象外'];
