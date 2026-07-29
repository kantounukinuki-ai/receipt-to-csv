import 'package:flutter/material.dart';
import 'services/services.dart';
import 'screens/auth_screen.dart';
import 'screens/home_screen.dart';

class ReceiptRakuApp extends StatefulWidget {
  const ReceiptRakuApp({super.key});

  @override
  State<ReceiptRakuApp> createState() => _ReceiptRakuAppState();
}

class _ReceiptRakuAppState extends State<ReceiptRakuApp> {
  bool _guest = false;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '領収書らくらくCSV',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF2563EB)),
      ),
      home: ListenableBuilder(
        listenable: authService,
        builder: (context, _) {
          if (!authService.ready) {
            return const Scaffold(body: Center(child: CircularProgressIndicator()));
          }
          if (authService.isSignedIn) {
            // ログイン中はログイン要求は不要（設定タブのログアウトで戻る）
            return HomeScreen(onRequestLogin: () {});
          }
          if (_guest) {
            return HomeScreen(onRequestLogin: () => setState(() => _guest = false));
          }
          return AuthScreen(onContinueAsGuest: () => setState(() => _guest = true));
        },
      ),
    );
  }
}
