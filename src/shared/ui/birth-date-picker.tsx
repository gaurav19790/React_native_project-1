import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useTheme, themed } from './theme';

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
function parse(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && dateKey(date) === value ? date : null;
}

export default function BirthDatePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { ui, colors } = useTheme();
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(new Date(2000, 0, 1));
  const [view, setView] = useState<'calendar' | 'years' | 'months'>('calendar');
  const today = new Date();
  const year = draft.getFullYear();
  const month = draft.getMonth();
  const days = new Date(year, month + 1, 0).getDate();
  const offset = new Date(year, month, 1).getDay();
  const changeMonth = (y: number, m: number) => {
    const day = Math.min(draft.getDate(), new Date(y, m + 1, 0).getDate());
    const next = new Date(y, m, day);
    setDraft(
      next > today ? new Date(today.getFullYear(), today.getMonth(), today.getDate()) : next,
    );
    setView('calendar');
  };
  const start = () => {
    const saved = parse(value);
    setDraft(
      saved && saved <= today && saved.getFullYear() >= 1900
        ? saved
        : new Date(today.getFullYear() - 25, 0, 1),
    );
    setView('calendar');
    setOpen(true);
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Date of birth"
        accessibilityHint="Open calendar to select your birth date"
        onPress={start}
        style={[ui.input, s.field]}
      >
        <Text style={{ color: value ? colors.ink : colors.muted, flex: 1 }}>
          {parse(value) ? `${draftLabel(value)}` : 'Select date of birth'}
        </Text>
        <Feather name="calendar" size={20} color={colors.green} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={s.backdrop}>
          <View style={s.dialog} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={ui.title}>
              Select date of birth
            </Text>
            <Text style={ui.caption}>Choose the year, month and day.</Text>
            <View style={s.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                disabled={year === 1900 && month === 0}
                onPress={() => changeMonth(year, month - 1)}
                style={s.arrow}
              >
                <Feather name="chevron-left" size={22} color={colors.green} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose birth month"
                onPress={() => setView('months')}
                style={s.heading}
              >
                <Text style={ui.secondaryText}>{months[month]}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose birth year"
                onPress={() => setView('years')}
                style={s.heading}
              >
                <Text style={ui.secondaryText}>{year}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next month"
                disabled={year === today.getFullYear() && month === today.getMonth()}
                onPress={() => changeMonth(year, month + 1)}
                style={s.arrow}
              >
                <Feather name="chevron-right" size={22} color={colors.green} />
              </Pressable>
            </View>
            {view === 'years' ? (
              <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={s.options}>
                {Array.from(
                  { length: today.getFullYear() - 1899 },
                  (_, i) => today.getFullYear() - i,
                ).map((y) => (
                  <Pressable
                    key={y}
                    accessibilityRole="button"
                    accessibilityLabel={`Birth year ${y}`}
                    accessibilityState={{ selected: year === y }}
                    style={[s.option, year === y && s.selected]}
                    onPress={() => changeMonth(y, month)}
                  >
                    <Text style={{ color: year === y ? colors.onLime : colors.ink }}>{y}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : view === 'months' ? (
              <View style={s.options}>
                {months.map((name, m) => (
                  <Pressable
                    key={name}
                    accessibilityRole="button"
                    accessibilityLabel={`Birth month ${name}`}
                    disabled={year === today.getFullYear() && m > today.getMonth()}
                    style={[s.option, month === m && s.selected]}
                    onPress={() => changeMonth(year, m)}
                  >
                    <Text style={{ color: month === m ? colors.onLime : colors.ink }}>{name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <View>
                <View style={s.week}>
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                    <Text key={day} style={s.weekday}>
                      {day}
                    </Text>
                  ))}
                </View>
                {Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) => (
                  <View key={week} style={s.week}>
                    {Array.from({ length: 7 }, (_, column) => {
                      const day = week * 7 + column - offset + 1;
                      if (day < 1 || day > days) return <View key={column} style={s.cell} />;
                      const date = new Date(year, month, day);
                      const disabled = date > today;
                      return (
                        <Pressable
                          key={column}
                          accessibilityRole="button"
                          accessibilityLabel={`Birth date ${dateKey(date)}`}
                          accessibilityState={{ selected: day === draft.getDate(), disabled }}
                          disabled={disabled}
                          onPress={() => setDraft(date)}
                          style={[
                            s.cell,
                            day === draft.getDate() && s.selected,
                            disabled && { opacity: 0.3 },
                          ]}
                        >
                          <Text style={{ color: day === draft.getDate() ? colors.onLime : colors.ink }}>{day}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}
            <Text style={[ui.body, { marginTop: 12 }]}>{draftLabel(dateKey(draft))}</Text>
            <View style={s.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel birth date"
                onPress={() => setOpen(false)}
                style={[ui.secondary, { flex: 1 }]}
              >
                <Text style={ui.secondaryText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm birth date"
                onPress={() => {
                  onChange(dateKey(draft));
                  setOpen(false);
                }}
                style={[ui.button, { flex: 1 }]}
              >
                <Text style={ui.buttonText}>Use date</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
function draftLabel(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return `${day} ${months[month - 1]} ${year}`;
}
const useStyles = themed(colors => StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backdrop: {
    flex: 1,
    backgroundColor: '#0008',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  dialog: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: 20,
    width: '100%',
    maxWidth: 420,
    gap: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrow: { padding: 10, minHeight: 44, justifyContent: 'center' },
  heading: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    width: '30%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.paper,
  },
  selected: { backgroundColor: colors.lime, borderRadius: 10 },
  week: { flexDirection: 'row' },
  weekday: { width: '14.2857%', textAlign: 'center', paddingVertical: 8, color: colors.muted },
  cell: { width: '14.2857%', height: 44, alignItems: 'center', justifyContent: 'center' },
}));
