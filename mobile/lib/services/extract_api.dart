import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config.dart';
import '../models/receipt.dart';

class ExtractException implements Exception {
  final String message;
  final int statusCode;
  final String? code; // "quota_exceeded" | "anon_limit" 等
  ExtractException(this.message, this.statusCode, [this.code]);
  @override
  String toString() => message;
}

// 撮影/選択した画像を /api/extract に送って構造化データを得る。
// ★Claude APIキーはアプリに埋め込まない。抽出は必ずこのサーバー経由。
class ExtractApi {
  // [imageBytes] は JPEG（image_picker で縮小済みを渡す）。[idToken] はログイン中のみ。
  static Future<List<Receipt>> extract({
    required List<int> imageBytes,
    String mediaType = 'image/jpeg',
    String? idToken,
  }) async {
    final res = await http.post(
      Uri.parse(AppConfig.extractEndpoint),
      headers: {
        'Content-Type': 'application/json',
        if (idToken != null) 'Authorization': 'Bearer $idToken',
      },
      body: jsonEncode({
        'imageBase64': base64Encode(imageBytes),
        'mediaType': mediaType,
      }),
    );

    Map<String, dynamic> data;
    try {
      data = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
    } catch (_) {
      throw ExtractException('解析結果を取得できませんでした。', res.statusCode);
    }

    if (res.statusCode != 200) {
      throw ExtractException(
        (data['error'] ?? '解析に失敗しました。') as String,
        res.statusCode,
        data['code'] as String?,
      );
    }

    final rows = (data['rows'] as List?) ?? const [];
    return rows
        .whereType<Map<String, dynamic>>()
        .map(Receipt.fromApi)
        .toList();
  }
}
