import numpy as np
from scipy import ndimage

class LesionAnalyzer:
    """
    محلل الآفات لاستخراج الخصائص المورفولوجية (الحجم، الشكل، الاتجاه، الجهة)
    """
    
    @staticmethod
    def analyze_mask(mask, slice_idx, total_slices):
        """
        تحليل قناع الآفات (Mask) لاستخراج الخصائص
        """
        # تحديد الآفات المنفصلة
        labeled_mask, num_lesions = ndimage.label(mask)
        lesions_data = []
        
        # فرضية أن منتصف الصورة (X-axis) هو الفاصل بين اليمين واليسار
        img_width = mask.shape[1]
        mid_x = img_width // 2
        
        for i in range(1, num_lesions + 1):
            lesion_pixels = (labeled_mask == i)
            size = np.sum(lesion_pixels)
            
            if size < 2: # تجاهل الضجيج الصغير جداً
                continue
                
            # حساب المركز
            coords = np.argwhere(lesion_pixels)
            center_y, center_x = coords.mean(axis=0)
            
            # تحديد الجهة (Side)
            if abs(center_x - mid_x) < 5: # قريبة جداً من المنتصف
                side = "Bilateral"
            elif center_x < mid_x:
                side = "Left"
            else:
                side = "Right"
            
            # تحديد النوع بناءً على الموقع (تبسيط)
            l_type = "Periventricular" # افتراضي
            if center_x < 30 or center_x > 98: l_type = "Juxtacortical"
            if slice_idx < total_slices * 0.3: l_type = "Infratentorial"
            
            # الشكل والاتجاه
            y_min, x_min = coords.min(axis=0)
            y_max, x_max = coords.max(axis=0)
            height = y_max - y_min
            width = x_max - x_min
            
            shape = "Round" if abs(height - width) < 2 else "Oval"
            orientation = "Vertical" if height > width else "Horizontal"
            
            # تحديد الفص (Lobe)
            if center_y < 40: lobe = "Frontal"
            elif center_y > 88: lobe = "Occipital"
            elif center_x < mid_x: lobe = "Parietal"
            else: lobe = "Temporal"
            
            lesions_data.append({
                "id": i,
                "size_px": int(size),
                "size_mm": round(size * 0.5, 2), # فرضية 0.5mm لكل بكسل
                "type": l_type,
                "shape": shape,
                "orientation": orientation,
                "center": (int(center_y), int(center_x)),
                "lobe": lobe,
                "side": side,
                "view": "Axial",
                "slice": int(slice_idx)
            })
            
        return lesions_data
