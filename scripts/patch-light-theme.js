const fs = require('fs');

const files = [
  'src/screens/profile/MeScreen.js',
  'src/screens/likes/LikesScreen.js',
  'src/screens/matches/MatchesScreen.js',
  'src/screens/standouts/StandoutsScreen.js',
  'src/screens/filters/FiltersScreen.js',
  'src/screens/settings/SettingsScreen.js',
  'src/screens/subscription/SubscriptionScreen.js',
];

for (const f of files) {
  let c = fs.readFileSync(f, 'utf8');
  c = c.replace(/import \{([^}]+)\} from '\.\.\/\.\.\/theme\/brand';/, (m, inner) => {
    const parts = inner
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.includes('INK')) parts.push('INK');
    if (!parts.includes('INK_MUTED')) parts.push('INK_MUTED');
    return `import { ${parts.join(', ')} } from '../../theme/brand';`;
  });
  c = c.replace(/color=\{CANVAS\}/g, 'color={INK}');
  c = c.replace(/color=\{MUTED\}/g, 'color={INK_MUTED}');
  fs.writeFileSync(f, c);
  console.log('updated', f);
}
