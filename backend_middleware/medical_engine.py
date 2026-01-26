import numpy as np

class MedicalDiagnosticEngine:
    """
    محرك التشخيص الطبي بناءً على معايير McDonald و Barkhof
    """
    
    @staticmethod
    def evaluate_mcdonald_2017(lesions):
        """
        تقييم معايير McDonald 2017 للانتشار في المكان (DIS)
        يتطلب وجود آفة واحدة على الأقل في منطقتين من 4 مناطق نموذجية
        """
        regions = {
            "periventricular": 0,
            "juxtacortical": 0, # أو cortical
            "infratentorial": 0,
            "spinal_cord": 0
        }
        
        for lesion in lesions:
            l_type = lesion.get('type', '').lower()
            if 'periventricular' in l_type: regions['periventricular'] += 1
            elif 'juxtacortical' in l_type or 'cortical' in l_type: regions['juxtacortical'] += 1
            elif 'infratentorial' in l_type: regions['infratentorial'] += 1
            elif 'spinal' in l_type: regions['spinal_cord'] += 1
            
        # حساب عدد المناطق التي بها آفات
        active_regions = sum(1 for count in regions.values() if count >= 1)
        
        dis_met = active_regions >= 2
        return dis_met, regions

    @staticmethod
    def evaluate_barkhof(lesions):
        """
        تقييم معايير Barkhof
        """
        counts = {
            "periventricular": 0,
            "juxtacortical": 0,
            "infratentorial": 0,
            "total": len(lesions)
        }
        
        for lesion in lesions:
            l_type = lesion.get('type', '').lower()
            if 'periventricular' in l_type: counts['periventricular'] += 1
            elif 'juxtacortical' in l_type: counts['juxtacortical'] += 1
            elif 'infratentorial' in l_type: counts['infratentorial'] += 1
            
        criteria_met = 0
        if counts['total'] >= 9: criteria_met += 1
        if counts['infratentorial'] >= 1: criteria_met += 1
        if counts['juxtacortical'] >= 1: criteria_met += 1
        if counts['periventricular'] >= 3: criteria_met += 1
        
        return criteria_met >= 3, counts

    @staticmethod
    def classify_diagnosis(mcdonald_met, barkhof_met, confidence):
        """
        التصنيف الثلاثي: Definitive, Probable, Possible
        """
        if mcdonald_met and confidence > 0.8:
            return "Definitive"
        elif mcdonald_met or barkhof_met or confidence > 0.6:
            return "Probable"
        elif confidence > 0.3:
            return "Possible"
        else:
            return "Negative"

    @staticmethod
    def get_clinical_interpretation(parameter, value):
        """
        إرجاع التفسير السريري لكل معامل
        """
        interpretations = {
            "Diagnosis Classification": {
                "Definitive": "All diagnostic criteria are fully met according to McDonald 2017.",
                "Probable": "Most criteria are met, but further follow-up or supporting evidence is required.",
                "Possible": "Initial findings are present but insufficient for a final diagnosis.",
                "Negative": "No significant MS-related lesions detected."
            },
            "Match Confidence": "Significantly above diagnostic threshold" if value > 0.85 else "Within expected diagnostic range",
            "Lesion Count": f"Discrete hyperintense foci detected in typical MS regions",
            "Total Lesion Volume": "Volumetric analysis of T2-FLAIR hyperintensities"
        }
        
        if parameter in interpretations:
            if isinstance(interpretations[parameter], dict):
                return interpretations[parameter].get(value, "Clinical assessment required.")
            return interpretations[parameter]
        return "Clinical assessment required."
