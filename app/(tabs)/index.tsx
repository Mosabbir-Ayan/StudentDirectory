
import { router } from "expo-router";
import React, {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import SearchBar from "@/components/search-bar";
import StudentDetail from "@/components/student-detail";
import StudentItem from "@/components/student-item";

import { useStudents } from "@/context/students-context";
import { Student } from "@/data/students";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/services/api";

export default function HomeScreen() {

    // Search input reference
    const searchRef = useRef<TextInput>(null);

    // Search query
    const [query, setQuery] = useState<string>("");

    // Get students from global context
    const { students, isLoading, error } = useStudents();

    // Selected student
    const [selectedStudent, setSelectedStudent] =
        useState<Student | null>(null);

    // Server search results
    const [results, setResults] = useState<Student[]>([]);

    // Search status
    const [isSearching, setIsSearching] = useState(true);
    const [searchError, setSearchError] = useState<string | null>(null);

    // Automatically focus search bar
    useEffect(() => {
        const timer = setTimeout(() => {
            searchRef.current?.focus();
        }, 300);

        return () => clearTimeout(timer);
    }, []);

    // Debounce search query
    const debouncedQuery = useDebounce(query, 300);

    // Handle student selection
    const handleSelect = useCallback((student: Student) => {
        setSelectedStudent((prev) =>
            prev?.id === student.id ? null : student
        );
    }, []);

    // Get the latest selected student from global context
    const selected =
        students.find(
            (student) => student.id === selectedStudent?.id
        ) ?? null;

    // Search students from server
    useEffect(() => {
        if (isLoading) return;

        let cancelled = false;

        setIsSearching(true);

        api.get<Student[]>("/students", {
            params: {
                q: debouncedQuery,
            },
        })
            .then(({ data }) => {
                if (cancelled) return;

                setResults(data);
                setSearchError(null);
            })
            .catch(() => {
                if (!cancelled) {
                    setSearchError(
                        "Search failed. Is the server running?"
                    );
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsSearching(false);
                }
            });

        return () => {
            cancelled = true;
        };

    }, [debouncedQuery, students, isLoading]);

    // Loading state
    if (isLoading) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <ActivityIndicator
                    size="large"
                    color="#0D9488"
                />

                <Text style={styles.loadingText}>
                    Loading students...
                </Text>
            </SafeAreaView>
        );
    }

    // Connection error state
    if (error) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <Text style={styles.errorTitle}>
                    Connection Error
                </Text>

                <Text style={styles.errorText}>
                    {error}
                </Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>

            {/* Header */}
            <View style={styles.titleBar}>
                <Text style={styles.title}>
                    Student Directory
                </Text>

                <Pressable
                    style={styles.addButton}
                    onPress={() =>
                        router.push("/(tabs)/add-student")
                    }
                >
                    <Text style={styles.addButtonText}>
                        + Add
                    </Text>
                </Pressable>
            </View>

            {/* Search bar */}
            <SearchBar
                ref={searchRef}
                value={query}
                onChangeText={setQuery}
            />

            {/* Search status */}
            <View style={styles.statusRow}>
                {searchError ? (
                    <Text style={[styles.searchStatus, styles.searchError]}>
                        {searchError}
                    </Text>
                ) : isSearching ? (
                    <Text style={styles.searchStatus}>
                        Searching...
                    </Text>
                ) : null}
            </View>

            {/* Student list */}
            <FlatList
                data={results}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <StudentItem
                        student={item}
                        onPress={handleSelect}
                        isSelected={
                            selected?.id === item.id
                        }
                    />
                )}
                ListEmptyComponent={
                    isSearching || searchError ? null : (
                        <View style={styles.empty}>
                            <Text style={styles.emptyText}>
                                No students match "{query}"
                            </Text>
                        </View>
                    )
                }
                keyboardShouldPersistTaps="handled"
            />

            {/* Selected student details */}
            {selected && (
                <StudentDetail
                    key={selected.id}
                    student={selected}
                />
            )}

        </SafeAreaView>
    );
}

// Styles
const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: "#F0F4F8",
    },

    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
        backgroundColor: "#F0F4F8",
    },

    loadingText: {
        marginTop: 12,
        color: "#64748B",
        fontSize: 14,
    },

    errorTitle: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#EF4444",
    },

    errorText: {
        color: "#64748B",
        marginTop: 8,
        textAlign: "center",
    },

    titleBar: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: "#0D1F4E",
    },

    title: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#FFFFFF",
    },

    addButton: {
        backgroundColor: "#0D9488",
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 8,
    },

    addButtonText: {
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 13,
    },

    empty: {
        padding: 40,
        alignItems: "center",
    },

    emptyText: {
        fontSize: 14,
        color: "#94A3B8",
    },

    statusRow: {
        height: 22,
        justifyContent: "center",
        paddingHorizontal: 16,
    },

    searchStatus: {
        fontSize: 11,
        color: "#94A3B8",
    },

    searchError: {
        color: "#EF4444",
    },

});
