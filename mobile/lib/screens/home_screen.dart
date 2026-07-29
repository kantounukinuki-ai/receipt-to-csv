import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../services/services.dart';
import 'receipts_screen.dart';
import 'result_screen.dart';
import 'settings_screen.dart';

class HomeScreen extends StatefulWidget {
  final VoidCallback onRequestLogin;
  const HomeScreen({super.key, required this.onRequestLogin});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    final tabs = [
      const _CaptureTab(),
      const ReceiptsScreen(),
      SettingsScreen(onRequestLogin: widget.onRequestLogin),
    ];
    const titles = ['領収書を撮る', '明細', '設定'];

    return Scaffold(
      appBar: AppBar(title: Text(titles[_index])),
      body: IndexedStack(index: _index, children: tabs),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.camera_alt_outlined), label: '撮る'),
          NavigationDestination(icon: Icon(Icons.list_alt), label: '明細'),
          NavigationDestination(icon: Icon(Icons.settings_outlined), label: '設定'),
        ],
      ),
    );
  }
}

class _CaptureTab extends StatefulWidget {
  const _CaptureTab();

  @override
  State<_CaptureTab> createState() => _CaptureTabState();
}

class _CaptureTabState extends State<_CaptureTab> {
  bool _busy = false;

  Future<void> _pickAndExtract(ImageSource source) async {
    final picker = ImagePicker();
    final XFile? file = await picker.pickImage(
      source: source,
      maxWidth: 1600,
      maxHeight: 1600,
      imageQuality: 85,
    );
    if (file == null) return;

    setState(() => _busy = true);
    try {
      final bytes = await file.readAsBytes();
      final token = await authService.idToken();
      final receipts = await ExtractApi.extract(
        imageBytes: bytes,
        idToken: token,
      );
      if (!mounted) return;
      if (receipts.isEmpty) {
        _showMessage('領収書を読み取れませんでした。明るく・全体が写るように撮り直してください。');
        return;
      }
      await Navigator.of(context).push(
        MaterialPageRoute<bool>(builder: (_) => ResultScreen(receipts: receipts)),
      );
    } on ExtractException catch (e) {
      if (!mounted) return;
      // 上限系はログイン導線を添える
      if (e.code == 'anon_limit') {
        _showMessage('${e.message}\n設定タブからログインしてください。');
      } else {
        _showMessage(e.message);
      }
    } catch (_) {
      if (!mounted) return;
      _showMessage('通信に失敗しました。時間をおいて再度お試しください。');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _showMessage(String msg) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(msg),
        actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('OK'))],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_busy) {
      return const Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('AIが読み取っています…'),
          ],
        ),
      );
    }
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Icon(Icons.receipt_long, size: 64),
            const SizedBox(height: 12),
            const Text(
              '領収書・レシートを撮影すると、日付・金額・支払先・勘定科目などをAIが自動で読み取ります。',
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey),
            ),
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: () => _pickAndExtract(ImageSource.camera),
              icon: const Icon(Icons.camera_alt),
              label: const Text('カメラで撮影'),
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: () => _pickAndExtract(ImageSource.gallery),
              icon: const Icon(Icons.photo_library_outlined),
              label: const Text('写真から選ぶ'),
            ),
            const SizedBox(height: 16),
            if (authService.user == null)
              const Text(
                '※ ログインしていないため、読み取り結果は保存されません。',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, color: Colors.grey),
              ),
          ],
        ),
      ),
    );
  }
}
