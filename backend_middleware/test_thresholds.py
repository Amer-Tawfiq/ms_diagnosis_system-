
class MedicalDiagnosticEngine:
    @staticmethod
    def classify_diagnosis(mcdonald_met, confidence):
        if confidence >= 0.95:
            return "Definitive"
        elif confidence >= 0.80:
            return "Probable"
        elif confidence >= 0.50:
            return "Possible"
        else:
            return "Negative"

def test_thresholds():
    print("--- Testing Specific Thresholds ---")
    
    cases = [
        (0.95, "Definitive"),
        (0.80, "Probable"),
        (0.50, "Possible"),
        (0.20, "Negative"),
        (0.96, "Definitive"), # Greater
        (0.85, "Probable"),   # Greater
        (0.55, "Possible"),   # Greater
        (0.30, "Negative")    # Greater
    ]
    
    for conf, expected in cases:
        result = MedicalDiagnosticEngine.classify_diagnosis(True, conf)
        if result == expected:
            print(f"✅ Confidence {conf} -> {result} (Expected: {expected})")
        else:
            print(f"❌ Confidence {conf} -> {result} (Expected: {expected})")

if __name__ == "__main__":
    test_thresholds()
