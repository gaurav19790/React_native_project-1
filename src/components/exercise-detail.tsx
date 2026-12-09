import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CatalogExercise, exerciseImage } from '../lib/exercises';
import { ui } from './ui';

function ReferencePhoto({
  exercise,
  path,
  index,
}: {
  exercise: CatalogExercise;
  path: string;
  index: number;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  return (
    <View
      style={{
        flex: 1,
        minWidth: 240,
        borderRadius: 18,
        overflow: 'hidden',
        backgroundColor: '#fff',
        borderColor: '#e1e5dc',
        borderWidth: 1,
      }}
    >
      {failed ? (
        <View style={{ height: 220, padding: 24, justifyContent: 'center' }}>
          <Text style={ui.body}>
            Photo unavailable. Check your connection; the instructions below remain available
            offline.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setFailed(false);
              setAttempt(attempt + 1);
            }}
          >
            <Text style={ui.link}>Retry photo {index + 1}</Text>
          </Pressable>
        </View>
      ) : (
        <Image
          key={attempt}
          source={{ uri: exerciseImage(path) }}
          style={{ width: '100%', height: 240 }}
          contentFit="contain"
          cachePolicy="memory-disk"
          accessibilityLabel={`${exercise.name} demonstration photo ${index + 1}`}
          onError={() => setFailed(true)}
          onLoad={() => setLoaded(true)}
        />
      )}
      {!failed && !loaded && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            height: 240,
            width: '100%',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <ActivityIndicator color="#526743" />
          <Text style={ui.caption}>Loading reference photo…</Text>
        </View>
      )}
      <Text style={[ui.label, { padding: 14, marginTop: 0 }]}>
        REFERENCE {index + 1} / {exercise.images.length}
      </Text>
    </View>
  );
}
export default function ExerciseDetail({
  exercise,
  onClose,
  onAdd,
  selected,
}: {
  exercise: CatalogExercise | null;
  onClose: () => void;
  onAdd?: () => void;
  selected?: boolean;
}) {
  return (
    <Modal
      visible={Boolean(exercise)}
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="fullScreen"
    >
      <SafeAreaView style={ui.safe}>
        {exercise && (
          <ScrollView
            contentContainerStyle={{
              padding: 24,
              paddingBottom: 50,
              maxWidth: 900,
              width: '100%',
              alignSelf: 'center',
              gap: 18,
            }}
          >
            <Pressable accessibilityRole="button" onPress={onClose}>
              <Text style={[ui.link, { textAlign: 'left' }]}>← Back to exercises</Text>
            </Pressable>
            <Text style={ui.eyebrow}>
              {exercise.category.toUpperCase()} / {exercise.level.toUpperCase()}
            </Text>
            <Text style={ui.largeTitle}>{exercise.name}</Text>
            <Text style={ui.body}>
              {exercise.primaryMuscles.join(', ')} ·{' '}
              {exercise.equipment ?? 'Equipment not specified'}
            </Text>
            <View style={ui.row}>
              {exercise.images.slice(0, 3).map((path, index) => (
                <ReferencePhoto key={path} exercise={exercise} path={path} index={index} />
              ))}
            </View>
            <View style={ui.card}>
              <Text style={ui.title}>How to perform</Text>
              {exercise.instructions.map((instruction, index) => (
                <View key={index} style={{ flexDirection: 'row', gap: 14, marginTop: 10 }}>
                  <Text style={[ui.eyebrow, { marginTop: 4 }]}>
                    {String(index + 1).padStart(2, '0')}
                  </Text>
                  <Text style={[ui.body, { flex: 1 }]}>{instruction}</Text>
                </View>
              ))}
            </View>
            <Text style={ui.body}>
              Secondary muscles: {exercise.secondaryMuscles.join(', ') || 'None listed'}. Use a
              controlled range of motion and a manageable load. Stop if you feel pain.
            </Text>
            {onAdd && (
              <Pressable
                accessibilityRole="button"
                disabled={selected}
                onPress={onAdd}
                style={[ui.button, selected && { opacity: 0.5 }]}
              >
                <Text style={ui.buttonText}>
                  {selected ? 'Already in your workout' : 'Add to my workout →'}
                </Text>
              </Pressable>
            )}
            <Text style={ui.caption}>
              Demonstration images and instructions: Free Exercise DB (Unlicense). Photos load
              online and are cached when available. This reference does not assess your individual
              form or medical suitability.
            </Text>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}
