import 'package:flutter/material.dart';
import '../models/receipt.dart';

// 1件の領収書を編集するフォーム。抽出結果の確認・修正／明細の編集で共用。
// 要確認(needsReview)のときは目立つ枠で表示し、目視確認を促す。
class ReceiptForm extends StatefulWidget {
  final Receipt receipt;
  const ReceiptForm({super.key, required this.receipt});

  @override
  State<ReceiptForm> createState() => _ReceiptFormState();
}

class _ReceiptFormState extends State<ReceiptForm> {
  late final TextEditingController _date;
  late final TextEditingController _amount;
  late final TextEditingController _payee;
  late final TextEditingController _taxAmount;
  late final TextEditingController _reg;

  @override
  void initState() {
    super.initState();
    final r = widget.receipt;
    _date = TextEditingController(text: r.date)..addListener(() => r.date = _date.text);
    _amount = TextEditingController(text: r.amount == 0 ? '' : '${r.amount}')
      ..addListener(() => r.amount = int.tryParse(_amount.text) ?? 0);
    _payee = TextEditingController(text: r.payee)..addListener(() => r.payee = _payee.text);
    _taxAmount = TextEditingController(text: r.taxAmount == 0 ? '' : '${r.taxAmount}')
      ..addListener(() => r.taxAmount = int.tryParse(_taxAmount.text) ?? 0);
    _reg = TextEditingController(text: r.registrationNumber)
      ..addListener(() => r.registrationNumber = _reg.text);
  }

  @override
  void dispose() {
    _date.dispose();
    _amount.dispose();
    _payee.dispose();
    _taxAmount.dispose();
    _reg.dispose();
    super.dispose();
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    DateTime initial = now;
    final parsed = DateTime.tryParse(widget.receipt.date);
    if (parsed != null) initial = parsed;
    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(now.year - 5),
      lastDate: now,
    );
    if (picked != null) {
      final s = '${picked.year.toString().padLeft(4, '0')}-'
          '${picked.month.toString().padLeft(2, '0')}-'
          '${picked.day.toString().padLeft(2, '0')}';
      _date.text = s;
    }
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.receipt;
    final border = r.needsReview
        ? BorderSide(color: Theme.of(context).colorScheme.tertiary, width: 1.5)
        : BorderSide(color: Theme.of(context).dividerColor);

    return Card(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: border,
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (r.needsReview)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: [
                    const Icon(Icons.error_outline, size: 16, color: Colors.orange),
                    const SizedBox(width: 4),
                    Text('要確認：内容をご確認ください',
                        style: TextStyle(fontSize: 12, color: Colors.orange.shade800)),
                  ],
                ),
              ),
            TextField(
              controller: _date,
              readOnly: true,
              onTap: _pickDate,
              decoration: const InputDecoration(labelText: '日付 (YYYY-MM-DD)'),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _amount,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: '金額（税込）'),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _payee,
              decoration: const InputDecoration(labelText: '支払先'),
            ),
            const SizedBox(height: 8),
            DropdownButtonFormField<String>(
              initialValue: kAccountOptions.contains(r.account) ? r.account : null,
              decoration: const InputDecoration(labelText: '勘定科目'),
              items: kAccountOptions
                  .map((a) => DropdownMenuItem(value: a, child: Text(a)))
                  .toList(),
              onChanged: (v) => r.account = v ?? '',
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: DropdownButtonFormField<String>(
                    initialValue: kTaxRateOptions.contains(r.taxRate) ? r.taxRate : null,
                    decoration: const InputDecoration(labelText: '税率'),
                    items: kTaxRateOptions
                        .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                        .toList(),
                    onChanged: (v) => r.taxRate = v ?? '',
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: TextField(
                    controller: _taxAmount,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: '消費税額'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _reg,
              decoration: const InputDecoration(labelText: '登録番号（T＋13桁）'),
            ),
          ],
        ),
      ),
    );
  }
}
