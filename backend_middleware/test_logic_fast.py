
class MedicalDiagnosticEngine:
    """محرك التشخيص الطبي المتقدم - يطبق معايير McDonald 2017"""
    
    @staticmethod
    def classify_diagnosis(mcdonald_met, confidence):
        """تصنيف التشخيص بناءً على المعايير والثقة"""
        if mcdonald_met and confidence > 0.8:
            return "Definitive"
        elif mcdonald_met or confidence > 0.5:
            return "Probable"
        else:
            return "Possible"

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
