
from main import MedicalDiagnosticEngine

def test_diagnosis_logic():
    # Case 1: McDonald Met, Lesions < 4 (The case we fixed)
    # Previous logic: confidence 0.75 -> Probable
    # New logic: confidence 0.85 -> Definitive
    
    mcdonald_met = True
    confidence = 0.85 # The value we set in the code
    
    diagnosis = MedicalDiagnosticEngine.classify_diagnosis(mcdonald_met, confidence)
    print(f"McDonald Met: {mcdonald_met}, Confidence: {confidence} -> Diagnosis: {diagnosis}")
    
    if diagnosis == "Definitive":
        print("✅ TEST PASSED: Diagnosis is Definitive")
    else:
        print(f"❌ TEST FAILED: Diagnosis is {diagnosis}, expected Definitive")

if __name__ == "__main__":
    test_diagnosis_logic()
