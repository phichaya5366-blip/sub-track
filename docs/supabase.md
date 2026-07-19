# โครงสร้างฐานข้อมูล Supabase (SubTrack)

เอกสารนี้อธิบายถึงโครงสร้างฐานข้อมูลปัจจุบันที่ใช้งานในโปรเจกต์ SubTrack (อ้างอิงจาก `types.ts` ล่าสุด) โดยครอบคลุมตารางหลักทั้งหมดและการเชื่อมโยงข้อมูล

## รายการตาราง (Tables)

### 1. `subjects` (ข้อมูลอาสาสมัคร)
ตารางหลักสำหรับเก็บข้อมูลประวัติและข้อมูลทางคลินิกเบื้องต้นของอาสาสมัครที่เข้าร่วมโครงการ
*   **ข้อมูลส่วนตัว:** `title` (คำนำหน้า), `first_name`, `last_name`, `nickname`, `gender`, `age`, `birth_date`
*   **ข้อมูลติดต่อและที่อยู่:** `phone`, `contact_channel`, `current_address`, `hometown_address`, `residence_duration`, `window_frequency`
*   **ข้อมูลสุขภาพพื้นฐาน:** `weight_kg`, `height_cm`, `bmi`, `bmi_category`
*   **ข้อมูลภูมิแพ้และโรคประจำตัว:** `has_allergy`, `allergy_diagnosed`, `allergy_group`, `allergy_symptoms`, `antihistamine_use`, `respiratory_disease`, `smoking`
*   **ข้อมูลบัญชีรับเงิน:** `bank_name`, `bank_account_number`, `bank_account_name`, `promptpay_number`
*   **ข้อมูลระบบ:** `id` (UUID), `subject_code`, `status`, `subject_type`, `user_id`

### 2. `vitals` (ข้อมูลสัญญาณชีพและองค์ประกอบร่างกาย)
ตารางสำหรับเก็บบันทึกข้อมูลสัญญาณชีพและผลการวัดองค์ประกอบร่างกาย (Body Composition) ของอาสาสมัครในแต่ละรอบการทดลอง
*   **การเชื่อมโยง:** เชื่อมกับ `subjects` ผ่าน `subject_id` และเชื่อมกับ `lab_sessions` ผ่าน `session_id`
*   **ข้อมูลสัญญาณชีพพื้นฐาน:** `bp_systolic`, `bp_diastolic`, `heart_rate`, `weight_kg`, `height_cm`
*   **ข้อมูลองค์ประกอบร่างกาย (Body Composition):** 
    *   `body_age` (อายุร่างกาย)
    *   `body_fat_pct`, `body_fat_kg` (ไขมัน)
    *   `muscle_pct`, `muscle_kg` (กล้ามเนื้อ)
    *   `fat_free_mass_kg` (มวลกายไร้ไขมัน)
    *   `bone_mass_kg` (มวลกระดูก)
    *   `bmr` (อัตราเผาผลาญพื้นฐาน)
    *   `body_water_pct` (เปอร์เซ็นต์น้ำ)
    *   `protein` (โปรตีน)
    *   `skeletal_muscle_kg` (กล้ามเนื้อลาย)
    *   `visceral_fat_index` (ระดับไขมันช่องท้อง)
*   **หมายเหตุ:** `body_comp_notes`

### 3. `lab_sessions` (รอบการทดลอง)
ตารางเก็บบันทึกตารางเวลาและการดำเนินการในแต่ละรอบการทดลองของอาสาสมัคร
*   **การเชื่อมโยง:** เชื่อมกับ `subjects` ผ่าน `subject_id`
*   **รายละเอียด:** 
    *   `scheduled_at`: เวลานัดหมาย
    *   `status`: สถานะของการทดลอง (เช่น pending, in_progress, completed, cancelled)
    *   `pre_check`: ข้อมูลการตรวจสอบก่อนเริ่ม
    *   `section1` ถึง `section4`: ข้อมูลผลลัพธ์ในแต่ละส่วนของการทดลอง (เก็บเป็น JSON)
    *   `post_eval`: การประเมินผลหลังจบการทดลอง
    *   `notes`: หมายเหตุเพิ่มเติม

### 4. `health_env_surveys` (แบบสอบถามสุขภาพและสิ่งแวดล้อม)
ตารางสำหรับเก็บข้อมูลแบบฟอร์มที่อาสาสมัครกรอกเกี่ยวกับที่อยู่อาศัยและสภาพแวดล้อม
*   **การเชื่อมโยง:** เชื่อมกับ `subjects` ผ่าน `subject_id`
*   **รายละเอียด:** มีคอลัมน์เก็บข้อมูลที่อยู่ (`current_address`, `hometown_address`), ความถี่ในการเปิดหน้าต่าง (`window_frequency`), ระยะเวลาอยู่อาศัย (`residence_duration`), และแหล่งมลพิษ (`pollution_sources` แบบ JSON) 
*(หมายเหตุ: ปัจจุบันข้อมูลบางส่วนเช่นที่อยู่ ถูกดึงไปรวมและอัปเดตในตาราง `subjects` ด้วยเพื่อความสะดวกในการเข้าถึงข้อมูลอาสาสมัครรวมในที่เดียว)*

### 5. `quota_config` (การตั้งค่าโควตา)
ตารางสำหรับกำหนดเป้าหมายจำนวนอาสาสมัครในแต่ละกลุ่มการทดลอง
*   **เงื่อนไขกลุ่มเป้าหมาย:** กำหนดผ่าน `gender`, `bmi_category`, และ `allergy_group`
*   **เป้าหมาย:** `target_count` (จำนวนที่ต้องการรับ)

### 6. `profiles` & `user_roles` (ผู้ใช้งานและสิทธิ์)
ตารางสำหรับจัดการผู้ใช้ระบบ (แอดมิน, นักวิจัย ฯลฯ)
*   **`profiles`**: เก็บข้อมูลผู้ใช้พื้นฐาน (`full_name`, `email`)
*   **`user_roles`**: เก็บสิทธิ์การใช้งาน (`role` เช่น `admin`, `user`) โดยผูกกับ `user_id`

## สรุปการปรับปรุงล่าสุด (Recent Updates)
*   มีการขยายตาราง **`vitals`** ให้ครอบคลุมคอลัมน์จากเครื่องวัด Body Composition แบบละเอียด
*   มีการเพิ่มฟิลด์ที่อยู่และข้อมูลส่วนตัวบางส่วน (เช่น `title`, `birth_date`) กลับเข้าไปในตาราง **`subjects`** โดยตรง เพื่อหลีกเลี่ยงการ Join ตารางที่ซับซ้อนในระบบหน้าจอการจัดการ
