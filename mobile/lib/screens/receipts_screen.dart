import 'package:flutter/material.dart';
import '../models/receipt.dart';
import '../services/services.dart';
import '../widgets/receipt_form.dart';

// 明細一覧（Firestore同期）。状態別フィルタ・確定/削除・編集。
class ReceiptsScreen extends StatefulWidget {
  const ReceiptsScreen({super.key});

  @override
  State<ReceiptsScreen> createState() => _ReceiptsScreenState();
}

class _ReceiptsScreenState extends State<ReceiptsScreen> {
  String _filter = 'all'; // all | draft | confirmed

  @override
  Widget build(BuildContext context) {
    final user = authService.user;
    if (user == null) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(24),
          child: Text('明細の保存・同期にはログインが必要です。設定タブからログインしてください。',
              textAlign: TextAlign.center),
        ),
      );
    }

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            children: [
              const Text('状態: '),
              const SizedBox(width: 8),
              DropdownButton<String>(
                value: _filter,
                items: const [
                  DropdownMenuItem(value: 'all', child: Text('すべて')),
                  DropdownMenuItem(value: 'draft', child: Text('未確認')),
                  DropdownMenuItem(value: 'confirmed', child: Text('確定')),
                ],
                onChanged: (v) => setState(() => _filter = v ?? 'all'),
              ),
            ],
          ),
        ),
        Expanded(
          child: StreamBuilder<List<Receipt>>(
            stream: receiptsRepo.watch(user.uid),
            builder: (context, snap) {
              if (snap.connectionState == ConnectionState.waiting) {
                return const Center(child: CircularProgressIndicator());
              }
              if (snap.hasError) {
                return const Center(child: Text('明細の読み込みに失敗しました。'));
              }
              final all = snap.data ?? const <Receipt>[];
              final items =
                  _filter == 'all' ? all : all.where((r) => r.status == _filter).toList();
              if (items.isEmpty) {
                return const Center(
                  child: Text('明細がありません。撮るタブで領収書を読み取ると保存されます。'),
                );
              }
              return ListView.separated(
                itemCount: items.length,
                separatorBuilder: (_, __) => const Divider(height: 1),
                itemBuilder: (context, i) {
                  final r = items[i];
                  return ListTile(
                    title: Text('${r.date.isEmpty ? '日付なし' : r.date}  ¥${r.amount}'),
                    subtitle: Text(
                      '${r.payee}・${r.account}'
                      '${r.taxRate.isNotEmpty ? '・${r.taxRate}' : ''}',
                    ),
                    leading: IconButton(
                      tooltip: r.status == 'confirmed' ? '確定' : '未確認',
                      icon: Icon(
                        r.status == 'confirmed'
                            ? Icons.check_circle
                            : Icons.radio_button_unchecked,
                        color: r.status == 'confirmed'
                            ? Theme.of(context).colorScheme.primary
                            : Colors.grey,
                      ),
                      onPressed: () async {
                        r.status = r.status == 'confirmed' ? 'draft' : 'confirmed';
                        await receiptsRepo.update(user.uid, r);
                      },
                    ),
                    trailing: IconButton(
                      icon: const Icon(Icons.delete_outline),
                      onPressed: () => _confirmDelete(user.uid, r),
                    ),
                    onTap: () => _edit(user.uid, r),
                  );
                },
              );
            },
          ),
        ),
      ],
    );
  }

  Future<void> _edit(String uid, Receipt r) async {
    await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => _EditReceiptScreen(uid: uid, receipt: r)),
    );
  }

  Future<void> _confirmDelete(String uid, Receipt r) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: const Text('この明細を削除しますか？'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('キャンセル')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('削除')),
        ],
      ),
    );
    if (ok == true && r.docId != null) {
      await receiptsRepo.delete(uid, r.docId!);
    }
  }
}

class _EditReceiptScreen extends StatelessWidget {
  final String uid;
  final Receipt receipt;
  const _EditReceiptScreen({required this.uid, required this.receipt});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('明細を編集')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(12),
        child: ReceiptForm(receipt: receipt),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: FilledButton(
            onPressed: () async {
              await receiptsRepo.update(uid, receipt);
              if (context.mounted) Navigator.of(context).pop();
            },
            child: const Text('保存'),
          ),
        ),
      ),
    );
  }
}
