export const APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var serviceRoleKey = "SUPABASE_SERVICE_ROLE_KEY_HERE";
    var supabaseUrl = "https://jogshtyadwldilfiwcmz.supabase.co/rest/v1/subjects?select=*,vitals(*),lab_sessions(*)&status=in.(approved,completed)";
    
    var data = { subjects: [], sessions: [] };
    var useWebhook = true;

    // Check if called from old frontend manual sync (bulk payload)
    if (e && e.postData && e.postData.contents) {
      try {
        var parsed = JSON.parse(e.postData.contents);
        if (parsed.subjects && Array.isArray(parsed.subjects)) {
          data = parsed;
          useWebhook = false;
        }
      } catch (err) {}
    }

    function f(val) {
      if (val === undefined || val === null || val === "" || String(val).trim() === "") return "-";
      return val;
    }

    if (useWebhook) {
      var options = {
        "method": "get",
        "headers": {
          "apikey": serviceRoleKey,
          "Authorization": "Bearer " + serviceRoleKey
        }
      };
      
      var res = UrlFetchApp.fetch(supabaseUrl, options);
      var dbRows = JSON.parse(res.getContentText());

      // Helper functions for parsing
      function getBmiCategory(bmi) {
        var label = "-";
        if (bmi) {
          if (bmi < 18.5) label = "Underweight";
          else if (bmi >= 18.5 && bmi < 23) label = "Normal";
          else if (bmi >= 23 && bmi < 25) label = "Overweight";
          else if (bmi >= 25 && bmi < 30) label = "Obese 1";
          else if (bmi >= 30) label = "Obese 2";
        }
        return { label: label };
      }

      function parseAllergySymptoms(arr) {
        if (!arr || !Array.isArray(arr) || arr.length === 0) return "-";
        var res = [];
        arr.forEach(function(s) {
          if (s === "nasal_congestion") res.push("คัดจมูก");
          else if (s === "runny_nose") res.push("น้ำมูกไหล");
          else if (s === "sneezing") res.push("จาม");
          else if (s === "itchy_nose") res.push("คัน/ขยี้จมูก");
          else if (s === "itchy_eyes") res.push("คัน/ขยี้ตา");
          else if (s === "red_eyes") res.push("ตาแดง");
          else if (s === "tearing") res.push("น้ำตาไหล");
        });
        return res.length > 0 ? res.join(", ") : "-";
      }

      function parseAsthmaSymptoms(arr) {
        if (!arr || !Array.isArray(arr) || arr.length === 0) return "-";
        var res = [];
        arr.forEach(function(s) {
          if (s === "cough") res.push("ไอ");
          else if (s === "chest_tightness") res.push("แน่นหน้าอก");
          else if (s === "shortness_of_breath") res.push("หอบเหนื่อย");
          else if (s === "wheezing") res.push("หายใจมีเสียงหวีด");
        });
        return res.length > 0 ? res.join(", ") : "-";
      }
      
      dbRows.forEach(function(r) {
        var bmiCat = getBmiCategory(r.bmi);
        var sortedVitals = (r.vitals || []).sort(function(a, b) {
          return new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime();
        });
        var latestVital = sortedVitals[0] || {};

        var sortedSessions = (r.lab_sessions || []).sort(function(a, b) {
          return new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime();
        });
        var latestSession = sortedSessions[0] || {};

        var sessionDate = "-";
        var sessionTime = "-";
        if (latestSession.scheduled_at) {
          var sDate = new Date(latestSession.scheduled_at);
          sessionDate = Utilities.formatDate(sDate, "Asia/Bangkok", "dd/MM/yyyy");
          sessionTime = Utilities.formatDate(sDate, "Asia/Bangkok", "HH:mm") + " น.";
        }

        var surveyNotes = {};
        if (r.notes) {
          try { surveyNotes = typeof r.notes === "string" ? JSON.parse(r.notes) : r.notes; } catch(e){}
        }

        var pollutionSymptomsStr = "-";
        if (surveyNotes.pollution_symptoms) {
          pollutionSymptomsStr = Array.isArray(surveyNotes.pollution_symptoms) 
            ? surveyNotes.pollution_symptoms.join(", ") 
            : String(surveyNotes.pollution_symptoms);
        }

        var hasCardioVal = (surveyNotes.medical_diagnosis_respiratory || r.respiratory_disease) ? "มี" : "ไม่มี";
        var cardioDetailsVal = surveyNotes.medical_diagnosis_details || r.respiratory_disease || "-";
        
        var fullName = [(r.title || ""), (r.first_name || ""), (r.last_name || "")].join(" ").trim();
        var birth_date_str = r.birth_date ? Utilities.formatDate(new Date(r.birth_date), "Asia/Bangkok", "dd/MM/yyyy") : "-";

        var session_status = "-";
        if (latestSession.status === "completed") session_status = "เสร็จสิ้น";
        else if (latestSession.status === "in_progress") session_status = "กำลังทดลอง";
        else if (latestSession.status === "scheduled") session_status = "จองเวลาแล้ว";

        var status_str = "-";
        if (r.status === "approved") status_str = "อนุมัติแล้ว";
        else if (r.status === "completed") status_str = "เสร็จสิ้น";
        else if (r.status === "pending") status_str = "รอพิจารณา";
        else if (r.status === "rejected") status_str = "ปฏิเสธ";

        var gender_str = r.gender === "male" ? "ชาย" : (r.gender === "female" ? "หญิง" : "-");
        var subject_type = r.subject_type === "internal" ? "ภายใน" : (r.subject_type === "external" ? "ภายนอก" : "-");

        var hometown_match = "-";
        if (surveyNotes.hometown_match === "yes") hometown_match = "ใช่";
        else if (surveyNotes.hometown_match === "no") hometown_match = "ไม่ใช่";

        var smoking_status = "ไม่สูบ";
        if (r.smoking === "never" || surveyNotes.smoking_status === "never" || surveyNotes.smoking_status === "never_smoked") {
          smoking_status = "ไม่สูบ";
        } else if (r.smoking === "former" || surveyNotes.smoking_status === "former" || surveyNotes.smoking_status === "former_smoker") {
          smoking_status = "เคยสูบ";
        } else if (r.smoking === "current" || surveyNotes.smoking_status === "current" || surveyNotes.smoking_status === "current_smoker") {
          smoking_status = "สูบอยู่";
        }

        data.subjects.push({
          subject_code: f(r.subject_code),
          subject_type: f(subject_type),
          name: f(fullName),
          status: f(status_str),
          session_status: f(session_status),
          form_status: f(r.current_address ? "ทำฟอร์มแล้ว" : "-"),
          session_date: f(sessionDate),
          session_time: f(sessionTime),
          gender: f(gender_str),
          age: f(r.age),
          weight_kg: f(r.weight_kg),
          lab_weight: f(latestVital.weight_kg),
          height_cm: f(r.height_cm),
          bmi: f(r.bmi ? Number(r.bmi).toFixed(1) : "-"),
          birth_date: f(birth_date_str),
          bmi_category: f(bmiCat.label),
          bmi_notes: f(r.bmi_notes),
          asthma: f((!r.respiratory_disease || r.respiratory_disease === "none") ? "ไม่มี" : r.respiratory_disease),
          has_allergy: f(r.has_allergy ? "มี" : "ไม่มี"),
          allergy_source: f(r.allergy_diagnosed),
          has_cardio_disease: f(hasCardioVal),
          cardio_disease_name: f(cardioDetailsVal),
          current_address: f(r.current_address),
          hometown_address: f(r.hometown_address),
          hometown_match: f(hometown_match),
          residence_duration: f(r.residence_duration),
          window_frequency: f(r.window_frequency),
          ac_frequency: f(surveyNotes.ac_frequency),
          air_purifier_use: f(surveyNotes.air_purifier_use),
          air_purifier_hours: f(surveyNotes.air_purifier_hours ? surveyNotes.air_purifier_hours + " ชม./วัน" : "-"),
          filter_change_frequency: f(surveyNotes.filter_change_frequency),
          smoking_status: f(smoking_status),
          smoking_duration: f(surveyNotes.smoking_duration),
          family_smoking: f(surveyNotes.family_smoking),
          pollution_symptoms: f(pollutionSymptomsStr),
          symptom_frequency: f(r.symptom_frequency),
          life_impact: f(r.life_impact),
          antihistamine_use: f(r.antihistamine_use),
          consent: "ยอมรับ",
          phone: f(r.phone),
          contact_channel: f(r.contact_channel),
          bank_info: f((r.bank_name || "-") + " " + (r.bank_account_number || "-") + " " + (r.bank_account_name || "-") + " " + (r.promptpay_number || "-"))
        });

        // ---------------- Sessions Logic ----------------
        var pc = {}; try { pc = typeof latestSession.pre_check === "string" ? JSON.parse(latestSession.pre_check) : latestSession.pre_check || {}; } catch(e){}
        var pe = {}; try { pe = typeof latestSession.post_eval === "string" ? JSON.parse(latestSession.post_eval) : latestSession.post_eval || {}; } catch(e){}
        
        var parseSection = function(sec) {
          if (!sec) return { start: "-", end: "-", comfort: "-", symptoms: "-", other: "-" };
          try {
            var parsed = typeof sec === "string" ? JSON.parse(sec) : sec;
            var comfortVal = parsed.comfort_rating !== undefined ? parsed.comfort_rating : (parsed.comfort !== undefined ? parsed.comfort : "-");
            return {
              start: parsed.start_time || "-",
              end: parsed.end_time || "-",
              comfort: comfortVal !== "-" ? String(comfortVal) : "-",
              symptoms: Array.isArray(parsed.symptoms) && parsed.symptoms.length > 0 ? parsed.symptoms.join(", ") : "-",
              other: parsed.other_symptoms || "-"
            };
          } catch (err) {
            return { start: "-", end: "-", comfort: "-", symptoms: "-", other: "-" };
          }
        };

        var s1 = parseSection(latestSession.section1);
        var s2 = parseSection(latestSession.section2);
        var s3 = parseSection(latestSession.section3);
        var s4 = parseSection(latestSession.section4);
        
        var schedDate = latestSession.scheduled_at ? new Date(latestSession.scheduled_at) : null;
        var trialDateStr = "-";
        var trialTimeStr = "-";
        if (schedDate) {
          trialDateStr = Utilities.formatDate(schedDate, "Asia/Bangkok", "dd MMM yyyy");
          trialTimeStr = Utilities.formatDate(schedDate, "Asia/Bangkok", "HH:mm") + " น.";
        }

        var sleepDur = "-";
        if (pc.sleep_duration === "less_6h") sleepDur = "น้อยกว่า 6 ชม.";
        else if (pc.sleep_duration === "6_8h") sleepDur = "6 - 8 ชม.";
        else if (pc.sleep_duration === "more_8h") sleepDur = "มากกว่า 8 ชม.";

        var allergyDur = "-";
        if (pc.allergy_duration === "less_1h") allergyDur = "น้อยกว่า 1 ชม./วัน";
        else if (pc.allergy_duration === "more_1h") allergyDur = "1 ชม. หรือมากกว่า/วัน";

        data.sessions.push({
          subject_code: f(r.subject_code),
          subject_type: subject_type,
          name: f(fullName),
          gender: f(gender_str),
          age: f(r.age),
          height_cm: f(r.height_cm),
          weight_kg: f(r.weight_kg),
          bmi: f(r.bmi ? Number(r.bmi).toFixed(1) : "-"),
          bmi_category: f(bmiCat.label),
          allergy_group: r.allergy_group === "allergic" ? "กลุ่มภูมิแพ้" : "กลุ่มควบคุม",
          trial_datetime: schedDate ? trialDateStr + " เวลา " + trialTimeStr : "-",
          
          has_chronic_disease: surveyNotes.has_chronic_disease === "yes" ? "มี" : "ไม่มี",
          chronic_disease_details: surveyNotes.chronic_disease_details || "-",
          sleep_duration: sleepDur,
          sick_today: pc.sick_today === "yes" ? "ไม่สบาย" : "ปกติ",
          period_today: pc.period_today === "yes" ? "มีประจำเดือน" : "ไม่มี",
          caffeine_use: pc.caffeine_use === "yes" ? "ดื่ม" : "ไม่ได้ดื่ม",
          alcohol_use: pc.alcohol_use === "yes" ? "ดื่ม" : "ไม่ได้ดื่ม",
          smoking_use: pc.smoking_use === "yes" ? "สูบ" : "ไม่ได้สูบ",
          meds_use: pc.meds_use === "yes" ? "ทาน" : "ไม่ได้ทาน",
          meds_details: pc.meds_details || "-",
          other_issues: pc.other_issues || "-",
          allergy_symptoms: parseAllergySymptoms(pc.allergy_symptoms),
          allergy_duration: allergyDur,
          asthma_symptoms: parseAsthmaSymptoms(pc.asthma_symptoms),
          
          sec1_start: f(s1.start), sec1_end: f(s1.end), sec1_comfort: f(s1.comfort), sec1_symptoms: f(s1.symptoms), sec1_other: f(s1.other),
          sec2_start: f(s2.start), sec2_end: f(s2.end), sec2_comfort: f(s2.comfort), sec2_symptoms: f(s2.symptoms), sec2_other: f(s2.other),
          sec3_start: f(s3.start), sec3_end: f(s3.end), sec3_comfort: f(s3.comfort), sec3_symptoms: f(s3.symptoms), sec3_other: f(s3.other),
          sec4_start: f(s4.start), sec4_end: f(s4.end), sec4_comfort: f(s4.comfort), sec4_symptoms: f(s4.symptoms), sec4_other: f(s4.other),
          
          post_trial_date: pe.trial_date || "-",
          post_convenience: pe.convenience !== undefined ? pe.convenience : "-",
          post_understanding: pe.understanding !== undefined ? pe.understanding : "-",
          post_duration_appropriateness: pe.duration_appropriateness !== undefined ? pe.duration_appropriateness : "-",
          post_safety_feeling: pe.safety_feeling !== undefined ? pe.safety_feeling : "-",
          post_overall_satisfaction: pe.overall_satisfaction !== undefined ? pe.overall_satisfaction : "-",
          post_suggestions: pe.suggestions || "-",
          notes: latestSession.notes || "-"
        });
      });
    }

    // ----------------------------------------------------
    // ชีทแรก: ข้อมูลอาสาสมัคร (Subjects Sheet)
    // ----------------------------------------------------
    var sheet1 = ss.getSheetByName("ข้อมูลอาสาสมัคร") || ss.insertSheet("ข้อมูลอาสาสมัคร");
    var headers1 = [
      "รหัสผู้เข้าร่วม", "ประเภท", "ชื่อ-สกุล", "ผลการคัดกรองผู้สมัคร", 
      "สถานะการเข้าทดลอง", "สถานะการทำฟอร์ม ข้อมูลสัมผัสฝุ่น", "วันที่เข้ารับการทดลอง", 
      "เวลาที่เข้ารับการทดลอง", "เพศกำเนิด", "อายุ (ปี)", 
      "น้ำหนัก (กิโลกรัม)", "น้ำหนัก ณ ห้องทดลอง", "ส่วนสูง (เซนติเมตร)", "BMI(kg/m2)", 
      "วัน/เดือน/ปี เกิด (ปี ค.ศ.)", "แปลผล BMI", "หมายเหตุเกณฑ์ BMI", 
      "ท่าน เคยมีหรือมีอาการหอบ/หอบหืด หรือไม่", "ท่านมีอาการแพ้ฝุ่นหรือเป็นโรคภูมิแพ้หรือไม่", 
      "หากท่านมีอาการแพ้ฝุ่นหรือเป็นโรคภูมิแพ้ ให้ระบุสภาพแวดล้อมที่ท่านอาศัยหรือเคยอาศัยว่ามีแหล่งกำเนิดฝุ่นมาจากที่ใด", 
      "ท่านมีโรคประจำตัวหรือประวัติการเจ็บป่วย ที่เกี่ยวข้องกับระบบประสาท หรือระบบหัวใจและหลอดเลือด เช่น โรคหัวใจ ความดันโลหิตสูง หรือไม่", 
      "(ถ้ามี) โรคประจำตัวของท่านคือโรคอะไร", 
      "ที่อยู่ปัจจุบัน", "ภูมิลำเนาเดิม", "ภูมิลำเนาตรงกับที่อยู่ปัจจุบัน", "ระยะเวลาพำนักในปัจจุบัน", 
      "ความถี่การเปิดหน้าต่าง", "การใช้งานเครื่องปรับอากาศ", "การใช้งานเครื่องฟอกอากาศ", 
      "ชั่วโมงการใช้เครื่องฟอกอากาศ", "ความถี่การเปลี่ยนแผ่นกรอง", "ประวัติการสูบบุหรี่", 
      "ระยะเวลาการสูบ", "บุคคลในบ้านสูบบุหรี่", "อาการเมื่อสัมผัสฝุ่น/มลพิษ",
      "ความบ่อยของอาการภูมิแพ้", "ผลกระทบของอาการต่อการดำเนินชีวิต", "การใช้ยาแก้แพ้",
      "ยอมรับเพื่อปฏิบัติตามคำชี้แจงหรือไม่", "เบอร์โทรศัพท์ที่ติดต่อได้สะดวก", "ช่องทางการติดต่ออื่น ๆ", 
      "หลายเลขบัญชีธนาคาร"
    ];
    sheet1.getRange(1, 1, 1, Math.max(sheet1.getLastColumn(), headers1.length)).clearContent();
    sheet1.getRange(1, 1, 1, headers1.length).setValues([headers1]);
    
    var sheet1Data = sheet1.getDataRange().getValues();
    var nameToRowIndex = {};
    for (var i = 1; i < sheet1Data.length; i++) {
      var fullName = sheet1Data[i][2];
      if (fullName) nameToRowIndex[fullName] = i + 1;
    }
    
    var incomingNames = {};
    if (data.subjects && data.subjects.length > 0) {
      data.subjects.forEach(function(r) {
        var fullName = f(r.name);
        incomingNames[fullName] = true;
        var fullRow = [
          f(r.subject_code), f(r.subject_type), fullName, f(r.status), f(r.session_status), f(r.form_status), f(r.session_date), f(r.session_time),
          f(r.gender), f(r.age), f(r.weight_kg), f(r.lab_weight), f(r.height_cm), f(r.bmi), f(r.birth_date), f(r.bmi_category), f(r.bmi_notes),
          f(r.asthma), f(r.has_allergy), f(r.allergy_source), f(r.has_cardio_disease), f(r.cardio_disease_name),
          f(r.current_address), f(r.hometown_address), f(r.hometown_match), f(r.residence_duration), f(r.window_frequency), f(r.ac_frequency),
          f(r.air_purifier_use), f(r.air_purifier_hours), f(r.filter_change_frequency), f(r.smoking_status), f(r.smoking_duration), f(r.family_smoking),
          f(r.pollution_symptoms), f(r.symptom_frequency), f(r.life_impact), f(r.antihistamine_use), f(r.consent), f(r.phone), f(r.contact_channel), f(r.bank_info)
        ];
        var existingRow = nameToRowIndex[fullName];
        if (existingRow) sheet1.getRange(existingRow, 1, 1, fullRow.length).setValues([fullRow]);
        else sheet1.appendRow(fullRow);
      });
    }

    for (var i = sheet1Data.length - 1; i >= 1; i--) {
      var fullName = sheet1Data[i][2];
      if (fullName && !incomingNames[fullName]) sheet1.deleteRow(i + 1);
    }
    
    var lastRow1 = sheet1.getLastRow();
    if (lastRow1 >= 1) {
      sheet1.getRange(1, 1, 1, 8).setBackground("#90CAF9").setFontWeight("bold").setHorizontalAlignment("center");
      sheet1.getRange(1, 9, 1, 9).setBackground("#FFF59D").setFontWeight("bold").setHorizontalAlignment("center");
      sheet1.getRange(1, 18, 1, 21).setBackground("#CFD8DC").setFontWeight("bold").setHorizontalAlignment("center");
      sheet1.getRange(1, 39, 1, 4).setBackground("#F8BBD0").setFontWeight("bold").setHorizontalAlignment("center");
    }
    
    // ชีทที่สอง: ข้อมูลการเก็บสัญญาณ (Experiment Signal Data Sheet)
    var sheet2 = ss.getSheetByName("ข้อมูลการเก็บสัญญาณ") || ss.insertSheet("ข้อมูลการเก็บสัญญาณ");
    var headers2 = [
      "รหัสผู้เข้าร่วม (Subject ID)", "ประเภทซับเจค (ซับใน ซับนอก)", "ชื่อ-นามสกุล", "เพศ", "อายุ (ปี)", 
      "ส่วนสูง (เซนติเมตร)", "น้ำหนัก (กิโลกรัม)", "BMI", "แปลผล BMI", "กลุ่มภูมิแพ้", "วันและเวลาที่เข้ารับการทดลอง",
      
      "6. คุณมี โรคประจำตัวที่แพทย์เคยวินิจฉัยหรือไม่ (เช่น ภูมิแพ้ หอบหืด ความดันโลหิตสูง ฯลฯ)", "รายละเอียดโรคประจำตัวและรายละเอียดเพิ่มเติม", "1. เมื่อคืนนี้ (คืนก่อนการทดลอง) ท่านนอนหลับพักผ่อนนานเท่าใด?", "2. ในวันนี้ ท่านมีไข้ เป็นหวัด หรือรู้สึกไม่สบายตัว (เช่น ปวดหัว ปวดท้อง) หรือไม่?", "3. (สำหรับผู้เข้าร่วมเพศหญิง) ขณะนี้ท่านอยู่ในช่วงมีประจำเดือนหรือไม่?", 
      "4.1 เครื่องดื่มคาเฟอีน (ชา กาแฟ น้ำอัดลม เครื่องดื่มชูกำลัง)", "4.2 เครื่องดื่มแอลกอฮอล์", "4.3 สูบบุหรี่ (รวมถึงบุหรี่ไฟฟ้า)", "4.4 ยาทุกชนิด (เช่น ยาแก้แพ้ หรือ ยาแก้ปวด)", "รายละเอียดชื่อยา/ประเภทประวัติการรักษา", 
      "อาการอื่นๆ เพิ่มเติมก่อนเข้าร่วม (เช่น นอนไม่หลับสะสม)", "1. ในช่วง 1 เดือนที่ผ่านมา คุณมีอาการเหล่านี้หรือไม่ (เลือกได้มากกว่า 1 ข้อ)", "2. โดยเฉลี่ยแล้ว อาการดังกล่าวที่คุณเป็นนั้น มีระยะเวลารวมกันนานเท่าใดใน 1 วัน", "1. ในช่วง 12 เดือนที่ผ่านมา คุณเคยมีอาการเหล่านี้หรือไม่ (เลือกได้มากกว่า 1 ข้อ)",
      
      "รอบที่ 1: เวลาเริ่มต้น", "รอบที่ 1: เวลาสิ้นสุด", "รอบที่ 1: ระดับความสบายที่รู้สึกระหว่างการทดลอง (ช่วงที่ 1)", "รอบที่ 1: อาการที่แสดงออกในห้องนี้เป็นอย่างไร (เลือกได้มากกว่า 1 ข้อ)", "รอบที่ 1: รู้สึกอื่น ๆ ใน Section 1",
      "รอบที่ 2: เวลาเริ่มต้น", "รอบที่ 2: เวลาสิ้นสุด", "รอบที่ 2: ระดับความสบายที่รู้สึกระหว่างการทดลอง (ช่วงที่ 2)", "รอบที่ 2: อาการที่แสดงออกในห้องนี้เป็นอย่างไร (เลือกได้มากกว่า 1 ข้อ)", "รอบที่ 2: รู้สึกอื่น ๆ ใน Section 2",
      "รอบที่ 3: เวลาเริ่มต้น", "รอบที่ 3: เวลาสิ้นสุด", "รอบที่ 3: ระดับความสบายที่รู้สึกระหว่างการทดลอง (ช่วงที่ 3)", "รอบที่ 3: อาการที่แสดงออกในห้องนี้เป็นอย่างไร (เลือกได้มากกว่า 1 ข้อ)", "รอบที่ 3: รู้สึกอื่น ๆ ใน Section 3",
      "รอบที่ 4: เวลาเริ่มต้น", "รอบที่ 4: เวลาสิ้นสุด", "รอบที่ 4: ระดับความสบายที่รู้สึกระหว่างการทดลอง (ช่วงที่ 4)", "รอบที่ 4: อาการที่แสดงออกในห้องนี้เป็นอย่างไร (เลือกได้มากกว่า 1 ข้อ)", "รอบที่ 4: รู้สึกอื่น ๆ ใน Section 4"
    ];

    sheet2.getRange(1, 1, 1, Math.max(sheet2.getLastColumn(), headers2.length)).clearContent();
    sheet2.getRange(1, 1, 1, headers2.length).setValues([headers2]);
    if (sheet2.getLastRow() > 1) {
      sheet2.getRange(2, 1, sheet2.getLastRow() - 1, sheet2.getLastColumn()).clearDataValidations().clearContent();
    }
    
    if (data.sessions && data.sessions.length > 0) {
      var rows2 = [];
      data.sessions.forEach(function(s) {
        rows2.push([
          f(s.subject_code),
          f(s.subject_type),
          f(s.name),
          f(s.gender),
          f(s.age),
          f(s.height_cm),
          f(s.weight_kg),
          f(s.bmi),
          f(s.bmi_category),
          f(s.allergy_group),
          f(s.trial_datetime),

          f(s.has_chronic_disease),
          f(s.chronic_disease_details),
          f(s.sleep_duration),
          f(s.sick_today),
          f(s.period_today),
          f(s.caffeine_use),
          f(s.alcohol_use),
          f(s.smoking_use),
          f(s.meds_use),
          f(s.meds_details),
          f(s.other_issues),
          f(s.allergy_symptoms),
          f(s.allergy_duration),
          f(s.asthma_symptoms),

          f(s.sec1_start), f(s.sec1_end), f(s.sec1_comfort), f(s.sec1_symptoms), f(s.sec1_other),
          f(s.sec2_start), f(s.sec2_end), f(s.sec2_comfort), f(s.sec2_symptoms), f(s.sec2_other),
          f(s.sec3_start), f(s.sec3_end), f(s.sec3_comfort), f(s.sec3_symptoms), f(s.sec3_other),
          f(s.sec4_start), f(s.sec4_end), f(s.sec4_comfort), f(s.sec4_symptoms), f(s.sec4_other)
        ]);
      });
      sheet2.getRange(2, 1, rows2.length, headers2.length).setValues(rows2);
    }

    return ContentService.createTextOutput(JSON.stringify({ "status": "success", "message": "อัปเดตข้อมูลแบบ Real-time สำเร็จ" })).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": error.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}
`;
