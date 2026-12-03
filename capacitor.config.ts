import type { CapacitorConfig } from '@capacitor/cli';

// The iOS app is a native shell around the live site. The app needs its server routes
// (/api/*) and far more art than fits in an app bundle, so the shell loads
// www.kingforall.com, and every Vercel deploy reaches the app with no App Store update.
// app-shell/ holds only the page shown when the site cannot be reached.
//
// The site sees `KingForAllApp` in the user agent and keeps to the App Store build
// there (src/lib/nativeApp.ts): no Intimate, no edit mode, no studio pages, and a
// consent step before Momal sends a question to the AI service.
const config: CapacitorConfig = {
	appId: 'com.kingforall.app',
	appName: 'King for All',
	webDir: 'app-shell',
	appendUserAgent: 'KingForAllApp',
	backgroundColor: '#000000',
	server: {
		url: 'https://www.kingforall.com',
		errorPath: 'offline.html'
	},
	ios: {
		contentInset: 'never',
		backgroundColor: '#000000',
		// a long press opens the link instead of a web-style preview card
		allowsLinkPreview: false,
		preferredContentMode: 'mobile'
	},
	plugins: {
		// The site lifts the launch screen once it has painted (startNativeShell);
		// the shell's view controller lifts it anyway after a few seconds.
		SplashScreen: {
			launchAutoHide: false,
			backgroundColor: '#f2ebdd',
			showSpinner: false
		},
		StatusBar: {
			overlaysWebView: true,
			style: 'DARK'
		}
	}
};

export default config;
