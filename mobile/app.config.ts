import type { ConfigContext, ExpoConfig } from "expo/config";

// Extends app.json. Google Sign-In's config plugin needs the iOS URL scheme at build time, so it is only
// added once GOOGLE_IOS_URL_SCHEME is set in mobile/.env — the dev build still works without it.
export default ({ config }: ConfigContext): ExpoConfig => {
  const googleIosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME;
  return {
    ...(config as ExpoConfig),
    plugins: [
      ...(config.plugins ?? []),
      ...(googleIosUrlScheme
        ? [["@react-native-google-signin/google-signin", { iosUrlScheme: googleIosUrlScheme }] as [string, object]]
        : []),
    ],
  };
};
