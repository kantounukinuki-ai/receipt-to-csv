// アプリ全体の設定値。
// API のベースURLは本番 Web と同一（/api/extract を共有）。
// ローカル検証時は --dart-define=API_BASE_URL=http://localhost:3000 で上書き可能。
class AppConfig {
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://aidevelope.jp',
  );

  static String get extractEndpoint => '$apiBaseUrl/api/extract';

  // Apple IAP のプロダクトID（App Store Connect で作成した Subscription に合わせる）
  static const String monthlyProductId = 'jp.aidevelope.receiptraku.monthly';
  static const String yearlyProductId = 'jp.aidevelope.receiptraku.yearly';
  static const Set<String> productIds = {monthlyProductId, yearlyProductId};

  // 無料枠（表示用。実際の上限判定はサーバー /api/extract 側で行う）
  static const int freeMonthlyLimit = 15;
  static const int paidMonthlyLimit = 150;
}
