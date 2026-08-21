// src/navigation/AppNavigator.js
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Feather } from '@expo/vector-icons';
import { DashboardScreen } from '../screens/DashboardScreen';
import { LogsScreen }       from '../screens/LogsScreen';
import { BlacklistScreen }  from '../screens/BlacklistScreen';
import { COLORS } from '../constants/colors';

const Tab = createBottomTabNavigator();

const ICONS = { Dashboard: 'shield', Logs: 'list', Blacklist: 'slash' };

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: {
            backgroundColor: COLORS.surface,
            borderTopColor: COLORS.border,
            borderTopWidth: 0.5,
            height: 62,
            paddingBottom: 10,
          },
          tabBarActiveTintColor:   COLORS.accent,
          tabBarInactiveTintColor: COLORS.muted,
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
          tabBarIcon: ({ color, size }) => (
            <Feather name={ICONS[route.name]} size={size - 2} color={color} />
          ),
        })}
      >
        <Tab.Screen name="Dashboard" component={DashboardScreen} />
        <Tab.Screen name="Logs"      component={LogsScreen} />
        <Tab.Screen name="Blacklist" component={BlacklistScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
