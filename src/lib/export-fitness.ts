import { Platform, Share } from 'react-native';
import type { AppState } from '../data/default-profile';
export async function exportFitnessData(state: AppState) {
  const contents = JSON.stringify({ exportedAt: new Date().toISOString(), data: state }, null, 2);
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'gymcoach-export.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else await Share.share({ title: 'GymCoach data export', message: contents });
}
