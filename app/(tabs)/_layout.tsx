// app/(tabs)/_layout.tsx — add Statistics tab

// import Ionicons
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
 
export default function TabLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: "#0D9488",
      tabBarInactiveTintColor: "#94A3B8", headerShown: false }}>
      <Tabs.Screen name="(home)" options={{ title: "Home",
        tabBarIcon: ({ color, size }) =>
          <Ionicons name="people-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="statistics" options={{ title: "Stats",
        tabBarIcon: ({ color, size }) =>
          <Ionicons name="bar-chart-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="bookmarks" options={{ title: "Bookmarks",
        tabBarIcon: ({ color, size }) =>
          <Ionicons name="bookmark-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="add-student" options={{ href: null }} />
    </Tabs>
  );
}
