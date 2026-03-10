
class MedicalDiagnosticEngine:
    @staticmethod
    def classify_diagnosis(mcdonald_met, confidence):
        # The new relaxed logic
        if confidence > 0.8:
            return "Definitive"
        elif mcdonald_met or confidence > 0.5:
            return "Probable"
        else:
            return "Possible"

def test_relaxed_logic():
    print("--- Testing Relaxed Diagnosis Logic ---")
    
    # Case 1: 2 Lesions, McDonald NOT Met (e.g. all in one region)
    # Start with confidence 0.85 (which we set in the code for >= 2 lesions)
    mcdonald_met = False
    lesion_count = 2
    confidence = 0.85
    
    diagnosis = MedicalDiagnosticEngine.classify_diagnosis(mcdonald_met, confidence)
    print(f"Case 1 (2 Lesions, McDonald False): Confidence={confidence} -> Diagnosis: {diagnosis}")
    
    if diagnosis == "Definitive":
        print("✅ Case 1 Passed")
    else:
        print("❌ Case 1 Failed")

    # Case 2: McDonald Met
    mcdonald_met = True
    confidence = 0.85
    diagnosis = MedicalDiagnosticEngine.classify_diagnosis(mcdonald_met, confidence)
    print(f"Case 2 (McDonald True): Confidence={confidence} -> Diagnosis: {diagnosis}")

    if diagnosis == "Definitive":
        print("✅ Case 2 Passed")
    else:
        print("❌ Case 2 Failed")

if __name__ == "__main__":
    test_relaxed_logic()
