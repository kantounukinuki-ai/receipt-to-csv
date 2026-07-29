import 'package:flutter/material.dart';
import '../models/receipt.dart';
import '../services/services.dart';
import '../widgets/receipt_form.dart';

// 抽出結果の確認・修正・保存。ログイン中はアカウント（Firestore）へ保存＝Web同期。
class ResultScreen extends StatefulWidget {
  final List<Receipt> receipts;
  const ResultScreen({super.key, required this.receipts});

  @override
  State<ResultScreen> createState() => _ResultScreenState();
}

class _ResultScreenState extends State<ResultScreen> {
  bool _saving = false;

  Future<void> _save() async {
    final user = authService.user;
    if (user == null) return;
    setState(() => _saving = true);
    try {
      await receiptsRepo.saveAll(user.uid, widget.receipts);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${widget.receipts.length}件を保存しました（明細で確認できます）。')),
      );
      Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('保存に失敗しました。時間をおいて再度お試しください。')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isGuest = authService.user == null;
    return Scaffold(
      appBar: AppBar(title: Text('読み取り結果（${widget.receipts.length}件）')),
      body: Column(
        children: [
          if (isGuest)
            Container(
              width: double.infinity,
              color: Colors.amber.shade50,
              padding: const EdgeInsets.all(12),
              child: const Text(
                'ログインすると、この結果をアカウントに保存してパソコンと同期できます。',
                style: TextStyle(fontSize: 13),
              ),
            ),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.all(12),
              itemCount: widget.receipts.length,
              itemBuilder: (context, i) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: ReceiptForm(receipt: widget.receipts[i]),
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: isGuest
          ? null
          : SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: FilledButton.icon(
                  onPressed: _saving ? null : _save,
                  icon: const Icon(Icons.save_outlined),
                  label: Text(_saving ? '保存中…' : 'アカウントに保存'),
                ),
              ),
            ),
    );
  }
}
