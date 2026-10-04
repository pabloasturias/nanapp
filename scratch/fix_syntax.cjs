const fs = require('fs');

const log = `App.tsx(70,45): error TS1003: Identifier expected.
components/NightCompanion.tsx(13,8): error TS1003: Identifier expected.
components/NightCompanion.tsx(14,8): error TS1003: Identifier expected.
components/NightCompanion.tsx(78,46): error TS1003: Identifier expected.
components/NightCompanion.tsx(90,26): error TS1003: Identifier expected.
components/NightCompanion.tsx(206,50): error TS1003: Identifier expected.
components/QuickLogFAB.tsx(40,23): error TS1003: Identifier expected.
components/tools/AgendaWidget.tsx(290,72): error TS1003: Identifier expected.
components/tools/AgendaWidget.tsx(325,60): error TS1003: Identifier expected.
components/tools/AgendaWidget.tsx(327,60): error TS1003: Identifier expected.
components/tools/BottleWidget.tsx(33,84): error TS1003: Identifier expected.
components/tools/BottleWidget.tsx(224,76): error TS1003: Identifier expected.
components/tools/BottleWidget.tsx(225,76): error TS1003: Identifier expected.
components/tools/BottleWidget.tsx(226,41): error TS1003: Identifier expected.
components/tools/BreastfeedingWidget.tsx(184,30): error TS1003: Identifier expected.
components/tools/DiaperWidget.tsx(9,46): error TS1003: Identifier expected.
components/tools/DiaperWidget.tsx(17,31): error TS1003: Identifier expected.
components/tools/DiaperWidget.tsx(18,29): error TS1003: Identifier expected.
components/tools/DiaperWidget.tsx(42,17): error TS1003: Identifier expected.
components/tools/DiaperWidget.tsx(100,31): error TS1003: Identifier expected.
components/tools/DiaperWidget.tsx(306,72): error TS1003: Identifier expected.
components/tools/GrowthWidget.tsx(315,73): error TS1003: Identifier expected.
components/tools/HeadPositionWidget.tsx(135,69): error TS1003: Identifier expected.
components/tools/MamaWidget.tsx(102,55): error TS1003: Identifier expected.
components/tools/MedsWidget.tsx(109,57): error TS1003: Identifier expected.
components/tools/NotesWidget.tsx(37,36): error TS1003: Identifier expected.
components/tools/NotesWidget.tsx(38,40): error TS1003: Identifier expected.
components/tools/NotesWidget.tsx(147,54): error TS1003: Identifier expected.
components/tools/NotesWidget.tsx(163,60): error TS1003: Identifier expected.
components/tools/RemindersWidget.tsx(79,38): error TS1003: Identifier expected.
components/tools/RemindersWidget.tsx(118,67): error TS1003: Identifier expected.
components/tools/SleepWidget.tsx(161,35): error TS1003: Identifier expected.
components/tools/SleepWidget.tsx(162,35): error TS1003: Identifier expected.
components/tools/SleepWidget.tsx(165,36): error TS1003: Identifier expected.
components/tools/SleepWidget.tsx(223,30): error TS1003: Identifier expected.
components/tools/SleepWidget.tsx(235,27): error TS1003: Identifier expected.
components/tools/SolidsWidget.tsx(12,29): error TS1003: Identifier expected.
components/tools/SolidsWidget.tsx(190,69): error TS1003: Identifier expected.
components/tools/SolidsWidget.tsx(192,69): error TS1003: Identifier expected.
components/tools/SolidsWidget.tsx(193,72): error TS1003: Identifier expected.
components/tools/TeethingWidget.tsx(402,128): error TS1003: Identifier expected.
components/tools/VaccinesWidget.tsx(261,60): error TS1003: Identifier expected.`;

const lines = log.split('\n');
const toFix = {};
lines.forEach(line => {
  const match = line.match(/(.+?)\((\d+),/);
  if (match) {
    let file = match[1];
    if (!toFix[file]) toFix[file] = [];
    toFix[file].push(parseInt(match[2], 10));
  }
});

Object.keys(toFix).forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let fileLines = content.split('\n');
  toFix[file].forEach(lineNum => {
    let idx = lineNum - 1;
    if (fileLines[idx]) {
      // replace {t('something')} with t('something')
      fileLines[idx] = fileLines[idx].replace(/\{t\('([^']+)'\)\}/g, "t('$1')");
    }
  });
  fs.writeFileSync(file, fileLines.join('\n'));
});
console.log('Fixed errors');
