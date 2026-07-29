import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config.dart';
import '../services/services.dart';

// 設定：アカウント／残枠／サブスク（Apple IAP）／各種リンク。
class SettingsScreen extends StatelessWidget {
  final VoidCallback onRequestLogin;
  const SettingsScreen({super.key, required this.onRequestLogin});

  Future<void> _open(String url) async {
    final uri = Uri.parse(url);
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = authService.user;

    return ListView(
      children: [
        const SizedBox(height: 8),
        if (user == null)
          ListTile(
            leading: const Icon(Icons.login),
            title: const Text('ログイン / 新規登録'),
            subtitle: const Text('保存・同期・サブスクにはログインが必要です'),
            onTap: onRequestLogin,
          )
        else ...[
          ListTile(
            leading: const Icon(Icons.person_outline),
            title: Text(user.email ?? 'アカウント'),
            subtitle: const Text('ログイン中'),
          ),
          _UsageTile(uid: user.uid),
          const Divider(),
          _SubscriptionSection(uid: user.uid),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.logout),
            title: const Text('ログアウト'),
            onTap: () => authService.signOut(),
          ),
        ],
        const Divider(),
        ListTile(
          leading: const Icon(Icons.privacy_tip_outlined),
          title: const Text('プライバシーポリシー'),
          onTap: () => _open('${AppConfig.apiBaseUrl}/privacy'),
        ),
        ListTile(
          leading: const Icon(Icons.description_outlined),
          title: const Text('利用規約'),
          onTap: () => _open('${AppConfig.apiBaseUrl}/terms'),
        ),
        ListTile(
          leading: const Icon(Icons.public),
          title: const Text('Web版を開く'),
          onTap: () => _open(AppConfig.apiBaseUrl),
        ),
      ],
    );
  }
}

class _UsageTile extends StatelessWidget {
  final String uid;
  const _UsageTile({required this.uid});

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<Usage>(
      stream: usageService.watch(uid),
      builder: (context, snap) {
        final u = snap.data ?? Usage.free;
        return ListTile(
          leading: const Icon(Icons.data_usage),
          title: Text('今月の残り：${u.remaining} / ${u.limit} 枚'),
          subtitle: Text(u.isPaid ? '有料プラン' : '無料プラン'),
        );
      },
    );
  }
}

class _SubscriptionSection extends StatelessWidget {
  final String uid;
  const _SubscriptionSection({required this.uid});

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<Usage>(
      stream: usageService.watch(uid),
      builder: (context, usageSnap) {
        final isPaid = (usageSnap.data ?? Usage.free).isPaid;
        return ListenableBuilder(
          listenable: iapService,
          builder: (context, _) {
            if (isPaid) {
              return ListTile(
                leading: const Icon(Icons.workspace_premium, color: Colors.amber),
                title: const Text('有料プランをご利用中'),
                subtitle: TextButton(
                  onPressed: () => iapService.restore(),
                  child: const Text('購入を復元'),
                ),
              );
            }
            if (!iapService.available) {
              return const ListTile(
                leading: Icon(Icons.workspace_premium_outlined),
                title: Text('サブスク（準備中）'),
                subtitle: Text('この端末では購入手続きを利用できません。'),
              );
            }
            return Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('アップグレード（実質無制限・月150枚まで）',
                      style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  FilledButton(
                    onPressed: iapService.purchasePending
                        ? null
                        : () => iapService.buy(AppConfig.monthlyProductId),
                    child: const Text('月額プラン ¥580'),
                  ),
                  const SizedBox(height: 8),
                  OutlinedButton(
                    onPressed: iapService.purchasePending
                        ? null
                        : () => iapService.buy(AppConfig.yearlyProductId),
                    child: const Text('年額プラン ¥3,800'),
                  ),
                  TextButton(
                    onPressed: () => iapService.restore(),
                    child: const Text('購入を復元'),
                  ),
                  if (iapService.lastError != null)
                    Text(iapService.lastError!,
                        style: const TextStyle(color: Colors.red, fontSize: 12)),
                ],
              ),
            );
          },
        );
      },
    );
  }
}
