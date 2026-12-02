const PUBLIC = new Set([
  'calls',
  'LoginScreen',
  'RegisterScreen',
  'AboutScreen',
  'HelpScreen',
  'OnboardingScreen',
  'SettingsScreen',
  'AlertsScreen',
  'OfficialServicesScreen',
  'OfficialCallDetailsScreen',
  '+not-found',
  'AccountScreen',
]);
export function isPublicCitizenRoute(segments: readonly string[]): boolean {
  if (!segments[0]) return true;
  if (segments[0] === '(tabs)')
    return (
      !segments[1] ||
      [
        'index',
        'TerritoryScreen',
        'FollowScreen',
        'ProfileScreen',
      ].includes(segments[1])
    );
  return PUBLIC.has(segments[0]);
}
