import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const reminderStorageKey = (uid) => `task-reminders:${uid}`;

async function readReminders(uid) {
  const stored = await AsyncStorage.getItem(reminderStorageKey(uid));
  return stored ? JSON.parse(stored) : {};
}

async function saveReminder(uid, taskId, notificationId) {
  const reminders = await readReminders(uid);
  reminders[taskId] = notificationId;
  await AsyncStorage.setItem(reminderStorageKey(uid), JSON.stringify(reminders));
}

export async function cancelTaskReminder(uid, taskId) {
  const reminders = await readReminders(uid);
  const notificationId = reminders[taskId];
  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
    delete reminders[taskId];
    await AsyncStorage.setItem(reminderStorageKey(uid), JSON.stringify(reminders));
  }
}

export async function scheduleTaskReminder(title, reminderAt) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('task-reminders', {
      name: 'Lembretes de tarefas',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const currentPermissions = await Notifications.getPermissionsAsync();
  const permissions = currentPermissions.granted
    ? currentPermissions
    : await Notifications.requestPermissionsAsync();
  if (!permissions.granted) return null;

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Lembrete de tarefa',
      body: title,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: reminderAt,
      ...(Platform.OS === 'android' ? { channelId: 'task-reminders' } : {}),
    },
  });

  return {
    save: (uid, taskId) => saveReminder(uid, taskId, notificationId),
  };
}
