import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import '../services/services.dart';

// ログイン画面（メール／Google／Apple ＋「ログインせずに試す」）。
class AuthScreen extends StatefulWidget {
  final VoidCallback onContinueAsGuest;
  const AuthScreen({super.key, required this.onContinueAsGuest});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _isSignup = false;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await action();
      // 成功時は authStateChanges 経由で画面が切り替わる
    } on FirebaseAuthException catch (e) {
      setState(() => _error = _mapError(e.code));
    } catch (e) {
      setState(() => _error = 'ログインに失敗しました。時間をおいて再度お試しください。');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  String _mapError(String code) {
    switch (code) {
      case 'invalid-email':
        return 'メールアドレスの形式が正しくありません。';
      case 'invalid-credential':
      case 'wrong-password':
      case 'user-not-found':
        return 'メールアドレスまたはパスワードが違います。';
      case 'email-already-in-use':
        return 'このメールアドレスは既に登録されています。';
      case 'weak-password':
        return 'パスワードは6文字以上で設定してください。';
      default:
        return 'ログインに失敗しました。時間をおいて再度お試しください。';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Icon(Icons.receipt_long, size: 48),
                  const SizedBox(height: 12),
                  Text('領収書らくらくCSV',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.headlineSmall),
                  const SizedBox(height: 8),
                  const Text(
                    'ログインすると、撮った領収書をアカウントに保存し、パソコンと同期できます。領収書画像は保存しません。',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13, color: Colors.grey),
                  ),
                  const SizedBox(height: 24),

                  OutlinedButton.icon(
                    onPressed: _busy ? null : () => _run(authService.signInWithApple),
                    icon: const Icon(Icons.apple),
                    label: const Text('Appleで続ける'),
                  ),
                  const SizedBox(height: 8),
                  OutlinedButton.icon(
                    onPressed: _busy ? null : () => _run(authService.signInWithGoogle),
                    icon: const Icon(Icons.g_mobiledata),
                    label: const Text('Googleで続ける'),
                  ),

                  const SizedBox(height: 16),
                  const Row(children: [
                    Expanded(child: Divider()),
                    Padding(
                      padding: EdgeInsets.symmetric(horizontal: 8),
                      child: Text('または', style: TextStyle(color: Colors.grey)),
                    ),
                    Expanded(child: Divider()),
                  ]),
                  const SizedBox(height: 16),

                  TextField(
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(labelText: 'メールアドレス'),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _password,
                    obscureText: true,
                    decoration: const InputDecoration(labelText: 'パスワード'),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 8),
                    Text(_error!, style: const TextStyle(color: Colors.red, fontSize: 13)),
                  ],
                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: _busy
                        ? null
                        : () => _run(() => _isSignup
                            ? authService.signUpWithEmail(_email.text.trim(), _password.text)
                            : authService.signInWithEmail(_email.text.trim(), _password.text)),
                    child: Text(_isSignup ? '登録する' : 'ログイン'),
                  ),
                  TextButton(
                    onPressed: _busy ? null : () => setState(() => _isSignup = !_isSignup),
                    child: Text(_isSignup ? '既にアカウントをお持ちの方はこちら' : '新規登録はこちら'),
                  ),

                  const SizedBox(height: 8),
                  TextButton(
                    onPressed: _busy ? null : widget.onContinueAsGuest,
                    child: const Text('ログインせずに試す（保存されません）'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
