import { router } from "expo-router";
import { useEffect, useState } from "react";

import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
} from "react-native";

import { useStudents } from "../context/students-context";
import { Student } from "../data/students";
import { showAlert } from "../services/alert";
import { api } from "../services/api";

import FormField from "./form-field";
import LocationField, { type LocationValue } from "./location-field";
import PhotoCapture from "./photo-capture";

interface FormData {
    name: string;
    studentId: string;
    department: string;
    bio: string;
    skillsText: string;
}

interface FormErrors {
    name?: string;
    studentId?: string;
    department?: string;
    bio?: string;
}

function validateForm(data: FormData): FormErrors {
    const newErrors: FormErrors = {};

    if (data.name.trim().length === 0) {
        newErrors.name = "Name is required.";
    } else if (data.name.trim().length < 3) {
        newErrors.name = "Name must be at least 3 characters.";
    }

    const idPattern = /^\d{2}-\d{5}-\d$/;

    if (data.studentId.trim().length === 0) {
        newErrors.studentId = "Student ID is required.";
    } else if (!idPattern.test(data.studentId.trim())) {
        newErrors.studentId =
            "Format must be NN-NNNNN-N (e.g. 22-12345-1).";
    }

    if (data.department.trim().length === 0) {
        newErrors.department = "Department is required.";
    }

    if (data.bio.trim().length === 0) {
        newErrors.bio = "Bio is required.";
    } else if (data.bio.trim().length < 10) {
        newErrors.bio = "Bio must be at least 10 characters.";
    }

    return newErrors;
}

export default function AddStudentForm() {
    const { dispatch, scannedStudentId, setScannedStudentId } = useStudents();

    const [formData, setFormData] = useState<FormData>({
        name: "",
        studentId: "",
        department: "",
        bio: "",
        skillsText: "",
    });

    const [errors, setErrors] = useState<FormErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [touched, setTouched] = useState<Record<string, boolean>>({});
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [submitTrigger, setSubmitTrigger] = useState(false);
    const [photo, setPhoto] = useState<string | null>(null);
    const [location, setLocation] = useState<LocationValue | null>(null);

    useEffect(() => {
        if (!scannedStudentId) return;

        setFormData((previous) => ({
            ...previous,
            studentId: scannedStudentId,
        }));

        setTouched((previous) => ({
            ...previous,
            studentId: true,
        }));

        setScannedStudentId(null);
    }, [scannedStudentId, setScannedStudentId]);

    const updateField = (
        field: keyof FormData,
        value: string
    ) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const markTouched = (field: keyof FormData) => {
        setTouched((prev) => ({
            ...prev,
            [field]: true,
        }));
    };

    const getFieldError = (field: keyof FormErrors) => {
        return touched[field] || submitAttempted
            ? errors[field]
            : undefined;
    };

    useEffect(() => {
        const newErrors = validateForm(formData);
        setErrors(newErrors);
    }, [formData]);

    const isFormValid =
        Object.keys(errors).length === 0 &&
        formData.name.trim().length > 0 &&
        formData.studentId.trim().length > 0 &&
        formData.department.trim().length > 0 &&
        formData.bio.trim().length > 0;

    const handleSubmitPress = () => {
        setTouched({
            name: true,
            studentId: true,
            department: true,
            bio: true,
            skillsText: true,
        });

        setSubmitAttempted(true);

        const currentErrors = validateForm(formData);
        setErrors(currentErrors);

        if (Object.keys(currentErrors).length === 0) {
            setIsSubmitting(true);
            setSubmitTrigger(true);
        }
    };

    useEffect(() => {
        if (!submitTrigger) return;

        let cancelled = false;

        const saveStudent = async () => {
            try {
                const { data } = await api.post<Student>(
                    "/students",
                    {
                        name: formData.name.trim(),
                        studentId: formData.studentId.trim(),
                        department: formData.department.trim(),
                        bio: formData.bio.trim(),
                        skills: formData.skillsText
                            .split(",")
                            .map((s) => s.trim())
                            .filter((s) => s.length > 0),
                        avatarUrl: photo ?? undefined,
                        location: location?.label ?? "",
                        latitude: location?.latitude ?? null,
                        longitude: location?.longitude ?? null,
                    }
                );

                if (cancelled) return;

                dispatch({
                    type: "ADD_STUDENT",
                    payload: data,
                });

                router.back();
            } catch (error) {
                if (!cancelled) {
                    showAlert(
                        "Error",
                        "Could not save student. Is the server running?"
                    );
                }
            } finally {
                if (!cancelled) {
                    setIsSubmitting(false);
                    setSubmitTrigger(false);
                }
            }
        };

        saveStudent();

        return () => {
            cancelled = true;
        };
    }, [submitTrigger]);

    return (
        <ScrollView
            style={styles.container}
            keyboardShouldPersistTaps="handled"
        >
            <Text style={styles.heading}>
                Join the Directory
            </Text>

            <Text style={styles.subheading}>
                Fill in your details below to add yourself to StudentDirectory.
            </Text>

            <PhotoCapture value={photo} onChange={setPhoto} />

            <FormField
                label="Full Name"
                value={formData.name}
                onChangeText={(text) => updateField("name", text)}
                onBlur={() => markTouched("name")}
                placeholder="e.g. Ashraful Haque"
                error={getFieldError("name")}
            />

            <FormField
                label="Student ID"
                value={formData.studentId}
                onChangeText={(text) => updateField("studentId", text)}
                onBlur={() => markTouched("studentId")}
                placeholder="e.g. 22-12345-1"
                autoCapitalize="none"
                error={getFieldError("studentId")}
            />

            <Pressable
                style={styles.scanButton}
                onPress={() => router.push("/scan-id")}
            >
                <Text style={styles.scanButtonText}>Scan Student ID</Text>
            </Pressable>

            <FormField
                label="Department"
                value={formData.department}
                onChangeText={(text) => updateField("department", text)}
                onBlur={() => markTouched("department")}
                placeholder="e.g. Computer Science"
                error={getFieldError("department")}
            />

            <LocationField value={location} onChange={setLocation} />

            <FormField
                label="Bio"
                value={formData.bio}
                onChangeText={(text) => updateField("bio", text)}
                onBlur={() => markTouched("bio")}
                placeholder="A short sentence about yourself..."
                multiline
                error={getFieldError("bio")}
            />

            <FormField
                label="Skills (comma-separated)"
                value={formData.skillsText}
                onChangeText={(text) => updateField("skillsText", text)}
                onBlur={() => markTouched("skillsText")}
                placeholder="e.g. React Native, TypeScript, Figma"
                autoCapitalize="none"
            />

            <Pressable
                style={[
                    styles.button,
                    (!isFormValid || isSubmitting) && styles.buttonDisabled,
                ]}
                onPress={handleSubmitPress}
                disabled={!isFormValid || isSubmitting}
            >
                {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                ) : (
                    <Text style={styles.buttonText}>
                        Join Directory
                    </Text>
                )}
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        padding: 20,
    },
    heading: {
        fontSize: 20,
        fontWeight: "800",
        color: "#0D1F4E",
        marginBottom: 4,
    },
    subheading: {
        fontSize: 13,
        color: "#64748B",
        marginBottom: 24,
        lineHeight: 19,
    },
    scanButton: {
        backgroundColor: "#E1F5EE",
        padding: 12,
        borderRadius: 10,
        alignItems: "center",
        marginTop: -8,
        marginBottom: 16,
    },
    scanButtonText: {
        color: "#0D9488",
        fontWeight: "700",
        fontSize: 13,
    },
    button: {
        backgroundColor: "#0D9488",
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
        marginTop: 8,
        marginBottom: 32,
    },
    buttonDisabled: {
        backgroundColor: "#CBD5E1",
    },
    buttonText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "700",
    },
});
//hello