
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

// Form data interface
interface FormData {
    name: string;
    studentId: string;
    department: string;
    bio: string;
    skillsText: string;
}

// Form errors interface
interface FormErrors {
    name?: string;
    studentId?: string;
    department?: string;
    bio?: string;
}

// Validation function
function validateForm(data: FormData): FormErrors {
    const newErrors: FormErrors = {};

    // Name validation
    if (data.name.trim().length === 0) {
        newErrors.name = "Name is required.";
    } else if (data.name.trim().length < 3) {
        newErrors.name = "Name must be at least 3 characters.";
    }

    // Student ID validation
    const idPattern = /^\d{2}-\d{5}-\d$/;

    if (data.studentId.trim().length === 0) {
        newErrors.studentId = "Student ID is required.";
    } else if (!idPattern.test(data.studentId.trim())) {
        newErrors.studentId =
            "Format must be NN-NNNNN-N (e.g. 22-12345-1).";
    }

    // Department validation
    if (data.department.trim().length === 0) {
        newErrors.department = "Department is required.";
    }

    // Bio validation
    if (data.bio.trim().length === 0) {
        newErrors.bio = "Bio is required.";
    } else if (data.bio.trim().length < 10) {
        newErrors.bio = "Bio must be at least 10 characters.";
    }

    return newErrors;
}

export default function AddStudentForm() {

    // Global student context
    const { dispatch } = useStudents();

    // Form state
    const [formData, setFormData] = useState<FormData>({
        name: "",
        studentId: "",
        department: "",
        bio: "",
        skillsText: "",
    });

    // Error state
    const [errors, setErrors] = useState<FormErrors>({});

    // Submission state
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Touched fields
    const [touched, setTouched] = useState<
        Record<string, boolean>
    >({});

    // Submit attempted state
    const [submitAttempted, setSubmitAttempted] = useState(false);

    // Submit trigger
    const [submitTrigger, setSubmitTrigger] = useState(false);

    // Update form fields
    const updateField = (
        field: keyof FormData,
        value: string
    ) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    // Mark field as touched
    const markTouched = (field: keyof FormData) => {
        setTouched((prev) => ({
            ...prev,
            [field]: true,
        }));
    };

    // Get field error
    const getFieldError = (field: keyof FormErrors) => {
        return touched[field] || submitAttempted
            ? errors[field]
            : undefined;
    };

    // Validate whenever form data changes
    useEffect(() => {
        const newErrors = validateForm(formData);
        setErrors(newErrors);
    }, [formData]);

    // Check form validity
    const isFormValid =
        Object.keys(errors).length === 0 &&
        formData.name.trim().length > 0 &&
        formData.studentId.trim().length > 0 &&
        formData.department.trim().length > 0 &&
        formData.bio.trim().length > 0;

    // Handle submit button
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

    // Submit effect: POST student to server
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
                    }
                );

                if (cancelled) return;

                // Add server-created student to global context
                dispatch({
                    type: "ADD_STUDENT",
                    payload: data,
                });

                // Return to directory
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

        // Cleanup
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

            {/* Full Name */}
            <FormField
                label="Full Name"
                value={formData.name}
                onChangeText={(text) =>
                    updateField("name", text)
                }
                onBlur={() => markTouched("name")}
                placeholder="e.g. Ashraful Haque"
                error={getFieldError("name")}
            />

            {/* Student ID */}
            <FormField
                label="Student ID"
                value={formData.studentId}
                onChangeText={(text) =>
                    updateField("studentId", text)
                }
                onBlur={() => markTouched("studentId")}
                placeholder="e.g. 22-12345-1"
                autoCapitalize="none"
                error={getFieldError("studentId")}
            />

            {/* Department */}
            <FormField
                label="Department"
                value={formData.department}
                onChangeText={(text) =>
                    updateField("department", text)
                }
                onBlur={() => markTouched("department")}
                placeholder="e.g. Computer Science"
                error={getFieldError("department")}
            />

            {/* Bio */}
            <FormField
                label="Bio"
                value={formData.bio}
                onChangeText={(text) =>
                    updateField("bio", text)
                }
                onBlur={() => markTouched("bio")}
                placeholder="A short sentence about yourself..."
                multiline
                error={getFieldError("bio")}
            />

            {/* Skills */}
            <FormField
                label="Skills (comma-separated)"
                value={formData.skillsText}
                onChangeText={(text) =>
                    updateField("skillsText", text)
                }
                onBlur={() => markTouched("skillsText")}
                placeholder="e.g. React Native, TypeScript, Figma"
                autoCapitalize="none"
            />

            {/* Submit Button */}
            <Pressable
                style={[
                    styles.button,
                    (!isFormValid || isSubmitting) &&
                        styles.buttonDisabled,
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

// Styles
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
