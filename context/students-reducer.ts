// context/students-reducer.ts

import { Student, STUDENTS } from "../data/students";


export type StudentsState = Student[];

// ── Action union type ────────────────────────────────────
// Every possible mutation is a named action object.
// TypeScript's union type ensures only valid actions can be dispatched.
export type StudentsAction =
    | { type: "ADD_STUDENT"; payload: Student }
    | { type: "REMOVE_STUDENT"; payload: string } // payload = student id
    | { type: "RESET" }
    | { type: "LOAD"; payload: Student[] } 
    | { type: "UPDATE_STUDENT"; payload: Student };


export function studentsReducer(state: StudentsState, action: StudentsAction): StudentsState {
    switch (action.type) {
        case "ADD_STUDENT":
            // Prepend the new student so it appears at the top of the list
            return [action.payload, ...state];

        case "REMOVE_STUDENT":
            // Return all students except the one with the matching id
            return state.filter((s) => s.id !== action.payload);

        case "RESET":
            // Replace the entire list with the original static data
            return STUDENTS;

        case "LOAD":
            // Replace the entire list with the array the server sent
            return action.payload;

        case "UPDATE_STUDENT":
            // Replace only the student whose id matches; keep every other student as-is.
            // map() builds a NEW array, so React sees a state change.
            return state.map((s) => (s.id === action.payload.id ? action.payload : s));

        default:
            // Unknown action — return state unchanged
            return state;
    }
}
