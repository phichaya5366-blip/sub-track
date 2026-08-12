export const APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var serviceRoleKey = "SUPABASE_SERVICE_ROLE_KEY_HERE";
    var supabaseUrl = "https://jogshtyadwldilfiwcmz.supabase.co/rest/v1/subjects?select=*,vitals(*),lab_sessions(*)&status=in.(approved,completed)";
    
    var data = { subjects: [], sessions: [], appointments: [], body_composition: [], post_trial: [] };
    var useWebhook = true;

    // Check if called from frontend manual sync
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

    function formatTime(val) {
      if (val === undefined || val === null || val === "" || String(val).trim() === "" || String(val).trim() === "-") return "-";
      var s = String(val).trim();
      if (s.indexOf("'") === 0) return s;
      var num = Number(s);
      if (!isNaN(num) && num > 0 && num < 1) {
        var totalSeconds = Math.round(num * 86400);
        var hours = Math.floor(totalSeconds / 3600);
        var mins = Math.floor((totalSeconds % 3600) / 60);
        var hStr = (hours < 10 ? "0" : "") + hours;
        var mStr = (mins < 10 ? "0" : "") + mins;
        return "'" + hStr + ":" + mStr;
      }
      if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(s)) {
        return "'" + s;
      }
      return s;
    }

    function sortData(arr) {
      if (!arr || !Array.isArray(arr)) return [];
      return arr.sort(function(a, b) {
        var c1 = (a.subject_code || "").toString();
        var c2 = (b.subject_code || "").toString();
        return c1.localeCompare(c2);
      });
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
          var timeB = new Date(b.scheduled_at || b.created_at || 0).getTime();
          var timeA = new Date(a.scheduled_at || a.created_at || 0).getTime();
          return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
        });
        var latestSession = sortedSessions[0] || {};

        var sessionDate = "-";
        var sessionTime = "-";
        if (latestSession.scheduled_at) {
          var sDate = new Date(latestSession.scheduled_at);
          sessionDate = Utilities.formatDate(sDate, "Asia/Bangkok", "dd/MM/yyyy");
          var h = sDate.getHours();
          var periodStr = h < 12 ? " (เช้า)" : " (บ่าย)";
          sessionTime = Utilities.formatDate(sDate, "Asia/Bangkok", "HH:mm") + " น." + periodStr;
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
        var subject_type = r.subject_type === "internal" ? "ภายใน" : (r.subject_type === "external" ? "ภายนอก" : (r.subject_type === "reserve" ? "สำรอง" : (r.subject_type || "-")));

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
          bank_info: (() => {
            var bParts = [];
            if (r.bank_name) bParts.push(r.bank_name);
            if (r.bank_account_number) bParts.push("เลขบัญชี: " + r.bank_account_number);
            if (r.bank_account_name) bParts.push("ชื่อบัญชี: " + r.bank_account_name);
            if (r.promptpay_number) bParts.push("พร้อมเพย์: " + r.promptpay_number);
            return bParts.length > 0 ? bParts.join(" | ") : "-";
          })()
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
              start: formatTime(parsed.start_time),
              end: formatTime(parsed.end_time),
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
          var h = schedDate.getHours();
          var periodStr = h < 12 ? " (เช้า)" : " (บ่าย)";
          trialTimeStr = Utilities.formatDate(schedDate, "Asia/Bangkok", "HH:mm") + " น." + periodStr;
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

        // Populate Body Composition
        data.body_composition.push({
          subject_code: f(r.subject_code),
          subject_type: f(subject_type),
          name: f(fullName),
          gender: f(gender_str),
          age: f(r.age),
          bmi: f(r.bmi ? Number(r.bmi).toFixed(1) : "-"),
          bmi_category: f(bmiCat.label),
          body_age: f(latestVital.body_age),
          body_fat_pct: f(latestVital.body_fat_pct),
          body_fat_kg: f(latestVital.body_fat_kg),
          muscle_pct: f(latestVital.muscle_pct),
          muscle_kg: f(latestVital.muscle_kg),
          fat_free_mass_kg: f(latestVital.fat_free_mass_kg),
          bone_mass_kg: f(latestVital.bone_mass_kg),
          bmr: f(latestVital.bmr),
          body_water_pct: f(latestVital.body_water_pct),
          protein: f(latestVital.protein),
          skeletal_muscle_kg: f(latestVital.skeletal_muscle_kg),
          visceral_fat_index: f(latestVital.visceral_fat_index),
          body_comp_notes: f(latestVital.body_comp_notes)
        });

        // Populate Post Trial
        var shortTrialDate = "-";
        if (schedDate) {
          shortTrialDate = Utilities.formatDate(schedDate, "Asia/Bangkok", "dd MMM yyyy");
        }
        data.post_trial.push({
          subject_code: f(r.subject_code),
          name: f(fullName),
          subject_type: f(subject_type),
          trial_date: shortTrialDate,
          convenience: pe.convenience !== undefined ? pe.convenience : "-",
          understanding: pe.understanding !== undefined ? pe.understanding : "-",
          duration_appropriateness: pe.duration_appropriateness !== undefined ? pe.duration_appropriateness : "-",
          safety_feeling: pe.safety_feeling !== undefined ? pe.safety_feeling : "-",
          overall_satisfaction: pe.overall_satisfaction !== undefined ? pe.overall_satisfaction : "-",
          suggestions: pe.suggestions || "-",
          notes: latestSession.notes || "-"
        });
        
        // Populate appointments for webhook fallback
        if (r.lab_sessions && Array.isArray(r.lab_sessions)) {
          r.lab_sessions.forEach(function(ls) {
            if (ls.status === "scheduled" && ls.scheduled_at) {
              data.appointments.push({
                subject_code: r.subject_code || "-",
                name: fullName,
                scheduled_at: ls.scheduled_at
              });
            }
          });
        }
      });
    }

    // Sort everything by subject_code
    data.subjects = sortData(data.subjects);
    data.sessions = sortData(data.sessions);
    data.body_composition = sortData(data.body_composition);
    data.post_trial = sortData(data.post_trial);

    // --- Helper to write sheet and preserve formatting ---
    function writeSheetSafe(sheetName, headers, dataRows) {
      var sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
      
      if (sheet.getMaxColumns() < headers.length) {
        sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
      }
      
      // Update headers
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      
      var lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        // Clear ONLY CONTENT, not formatting
        sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).clearContent();
      }
      
      if (dataRows.length > 0) {
        sheet.getRange(2, 1, dataRows.length, headers.length).setValues(dataRows);
        
        // Copy format from row 2 down to all new rows, to keep colors consistent
        if (dataRows.length > 1) {
          var formatRange = sheet.getRange(2, 1, 1, sheet.getLastColumn());
          var targetRange = sheet.getRange(3, 1, dataRows.length - 1, sheet.getLastColumn());
          formatRange.copyTo(targetRange, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
          formatRange.copyTo(targetRange, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
        }
      }
    }

    // ----------------------------------------------------
    // ชีทแรก: ข้อมูลอาสาสมัคร (Subjects Sheet)
    // ----------------------------------------------------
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
    
    var rows1 = [];
    data.subjects.forEach(function(r) {
      rows1.push([
        f(r.subject_code), f(r.subject_type), f(r.name), f(r.status), f(r.session_status), f(r.form_status), f(r.session_date), f(r.session_time),
        f(r.gender), f(r.age), f(r.weight_kg), f(r.lab_weight), f(r.height_cm), f(r.bmi), f(r.birth_date), f(r.bmi_category), f(r.bmi_notes),
        f(r.asthma), f(r.has_allergy), f(r.allergy_source), f(r.has_cardio_disease), f(r.cardio_disease_name),
        f(r.current_address), f(r.hometown_address), f(r.hometown_match), f(r.residence_duration), f(r.window_frequency), f(r.ac_frequency),
        f(r.air_purifier_use), f(r.air_purifier_hours), f(r.filter_change_frequency), f(r.smoking_status), f(r.smoking_duration), f(r.family_smoking),
        f(r.pollution_symptoms), f(r.symptom_frequency), f(r.life_impact), f(r.antihistamine_use), f(r.consent), f(r.phone), f(r.contact_channel), f(r.bank_info)
      ]);
    });
    writeSheetSafe("ข้อมูลอาสาสมัคร", headers1, rows1);
    
    // ----------------------------------------------------
    // ชีทที่ 2: ข้อมูลการเก็บสัญญาณ (Experiment Signal Data Sheet)
    // ----------------------------------------------------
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
    var rows2 = [];
    data.sessions.forEach(function(s) {
      rows2.push([
        f(s.subject_code), f(s.subject_type), f(s.name), f(s.gender), f(s.age), f(s.height_cm), f(s.weight_kg), f(s.bmi), f(s.bmi_category), f(s.allergy_group), f(s.trial_datetime),
        f(s.has_chronic_disease), f(s.chronic_disease_details), f(s.sleep_duration), f(s.sick_today), f(s.period_today), f(s.caffeine_use), f(s.alcohol_use), f(s.smoking_use), f(s.meds_use), f(s.meds_details), f(s.other_issues), f(s.allergy_symptoms), f(s.allergy_duration), f(s.asthma_symptoms),
        f(s.sec1_start), f(s.sec1_end), f(s.sec1_comfort), f(s.sec1_symptoms), f(s.sec1_other),
        f(s.sec2_start), f(s.sec2_end), f(s.sec2_comfort), f(s.sec2_symptoms), f(s.sec2_other),
        f(s.sec3_start), f(s.sec3_end), f(s.sec3_comfort), f(s.sec3_symptoms), f(s.sec3_other),
        f(s.sec4_start), f(s.sec4_end), f(s.sec4_comfort), f(s.sec4_symptoms), f(s.sec4_other)
      ]);
    });
    writeSheetSafe("ข้อมูลการเก็บสัญญาณ", headers2, rows2);

    // ----------------------------------------------------
    // ชีทที่ 3: องค์ประกอบของร่างกาย (Body Composition)
    // ----------------------------------------------------
    var headers4 = [
      "รหัสผู้เข้าร่วม", "ประเภทซับเจค (ซับใน ซับนอก)", "ชื่อ-นามสกุล", "เพศ", "อายุ (ปี)",
      "BMI", "แปลผล BMI", "อายุร่างกาย", "เปอร์เซ็นต์ไขมันในร่างกาย (BF%)", "ไขมันในร่างกาย (KG)",
      "เปอร์เซ็นต์มวลกล้ามเนื้อ", "มวลกล้ามเนื้อ (KG)", "มวลร่างกายโดยไม่รวมไขมัน (KG)", "มวลกระดูก (KG)",
      "อัตราการเผาพลาญขั้นต่ำในแต่ละวัน (BMR)", "น้ำในร่างกาย (%)", "โปรตีน", "กล้ามเนื้อลาย (KG)",
      "ดัชนีไขมันในช่องท้อง (VFI)", "หมายเหตุ"
    ];
    var rows4 = [];
    data.body_composition.forEach(function(b) {
      rows4.push([
        f(b.subject_code), f(b.subject_type), f(b.name), f(b.gender), f(b.age),
        f(b.bmi), f(b.bmi_category), f(b.body_age), f(b.body_fat_pct), f(b.body_fat_kg),
        f(b.muscle_pct), f(b.muscle_kg), f(b.fat_free_mass_kg), f(b.bone_mass_kg),
        f(b.bmr), f(b.body_water_pct), f(b.protein), f(b.skeletal_muscle_kg),
        f(b.visceral_fat_index), f(b.body_comp_notes)
      ]);
    });
    writeSheetSafe("องค์ประกอบร่างกาย", headers4, rows4);

    // ----------------------------------------------------
    // ชีทที่ 4: แบบประเมินหลังการทดลอง (Post Trial)
    // ----------------------------------------------------
    var headers5 = [
      "รหัสผู้เข้าร่วม", "ชื่อ-นามสกุล", "ประเภทอาสาสมัคร", "วันที่เข้าร่วมการทดลอง",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความสะดวกสบายในการเข้าร่วมการทดลอง]",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความเข้าใจในขั้นตอนการทดลอง]",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความเหมาะสมของระยะเวลาในการทดลอง]",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความรู้สึกปลอดภัยตลอดการทดลอง]",
      "โปรดประเมินความเห็นของท่านต่อการทดลองครั้งนี้ [ความพึงพอใจโดยรวมต่อการทดลอง]",
      "ท่านมีข้อคิดเห็นหรือคำแนะนำเพิ่มเติมสำหรับทีมวิจัยหรือไม่ อย่างไร",
      "บันทึกความคิดเห็นเพิ่มเติมของนักวิจัย"
    ];
    var rows5 = [];
    data.post_trial.forEach(function(p) {
      rows5.push([
        f(p.subject_code), f(p.name), f(p.subject_type), f(p.trial_date),
        f(p.convenience), f(p.understanding), f(p.duration_appropriateness),
        f(p.safety_feeling), f(p.overall_satisfaction), f(p.suggestions), f(p.notes)
      ]);
    });
    writeSheetSafe("แบบประเมินหลังการทดลอง", headers5, rows5);

    // ----------------------------------------------------
    
    // ชีทที่ 5: ตารางการเก็บข้อมูลซับเจค (Schedule)
    var debugLog = "";
    var sheet3 = ss.getSheetByName("ตารางการเก็บข้อมูลซับเจค");
    if (!sheet3) {
      throw new Error("หาชีท 'ตารางการเก็บข้อมูลซับเจค' ไม่เจอ กรุณาตรวจสอบชื่อชีทว่าสะกดถูกต้องและไม่มีเว้นวรรคส่วนเกิน");
    }
    if (!data.appointments || data.appointments.length === 0) {
      debugLog += " ไม่มีคิวนัดหมาย (scheduled) ในระบบเลย;";
    } else {
      var schedule = {};
      data.appointments.forEach(function(app) {
        if (!app.scheduled_at) return;
        var dateObj = new Date(app.scheduled_at);
        var thDay = Utilities.formatDate(dateObj, "Asia/Bangkok", "d");
        var thMonthIndex = parseInt(Utilities.formatDate(dateObj, "Asia/Bangkok", "M"), 10) - 1;
        var thMonths = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
        var thMonth = thMonths[thMonthIndex];
        var formattedDate = thDay + " " + thMonth;
        
        var hour = parseInt(Utilities.formatDate(dateObj, "Asia/Bangkok", "H"), 10);
        var period = hour < 12 ? "morning" : "afternoon";
        
        var endHour = hour === 8 ? 11 : (hour === 10 ? 12 : (hour === 15 ? 17 : hour + 2));
        var timeStr = Utilities.formatDate(dateObj, "Asia/Bangkok", "HH:mm");
        var endMinStr = Utilities.formatDate(dateObj, "Asia/Bangkok", "mm");
        var endTimeStr = (endHour < 10 ? "0" + endHour : endHour) + ":" + endMinStr;
        
        var sc = app.subject_code && app.subject_code !== "-" ? app.subject_code : app.name;
        var statusTag = app.status === "completed" ? " [เสร็จแล้ว]" : (app.status === "in_progress" ? " [กำลังทดลอง]" : "");
        var detailsDisplay = sc + " " + timeStr + "-" + endTimeStr + statusTag;
        
        if (!schedule[formattedDate]) {
          schedule[formattedDate] = { morning: [], afternoon: [], detailsArr: [] };
        }
        
        if (period === "morning") schedule[formattedDate].morning.push(sc);
        else schedule[formattedDate].afternoon.push(sc);
        
        schedule[formattedDate].detailsArr.push(detailsDisplay);
      });
      
      var startDate = new Date(2026, 6, 21); // 21 July 2026 (Month is 0-indexed)
      var thMonths = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
      var dayColors = [
        "#FFCDD2", // 0: Sunday (Red)
        "#FFF9C4", // 1: Monday (Yellow)
        "#F8BBD0", // 2: Tuesday (Pink)
        "#C8E6C9", // 3: Wednesday (Green)
        "#FFE0B2", // 4: Thursday (Orange)
        "#BBDEFB", // 5: Friday (Blue)
        "#E1BEE7"  // 6: Saturday (Purple)
      ];
      
      var headers = ["ช่วงเวลา"];
      var bgColors = ["#ffffff"];
      var days = 60;
      
      for (var i = 0; i < days; i++) {
        var d = new Date(2026, 6, 21 + i);
        var thDay = d.getDate();
        var thMonth = thMonths[d.getMonth()];
        headers.push(thDay + " " + thMonth);
        bgColors.push(dayColors[d.getDay()]);
      }
      
      // Setup labels in Col A
      sheet3.getRange(5, 1).setValue("เช้า");
      sheet3.getRange(6, 1).setValue("บ่าย");
      sheet3.getRange(7, 1).setValue("อาสาสมัคร");
      
      // Write headers to row 4
      sheet3.getRange(4, 1, 1, headers.length).setValues([headers]);
      
      // Apply background colors to rows 4-7
      var bgColorsMatrix = [bgColors, bgColors, bgColors, bgColors];
      sheet3.getRange(4, 1, 4, headers.length).setBackgrounds(bgColorsMatrix);
      
      // Clear previous schedule data
      sheet3.getRange(5, 2, 3, headers.length - 1).clearContent();
      
      var morningRow = [], afternoonRow = [], detailsRow = [];
      var matchedDates = 0;
      
      for (var i = 1; i < headers.length; i++) {
        var dateHeader = headers[i];
        if (schedule[dateHeader]) {
           matchedDates++;
           var dayData = schedule[dateHeader];
           morningRow.push(dayData.morning.join(", "));
           afternoonRow.push(dayData.afternoon.join(", "));
           detailsRow.push(dayData.detailsArr.join(", "));
        } else {
           morningRow.push(""); afternoonRow.push(""); detailsRow.push("");
        }
      }
      
      if (matchedDates === 0) {
        debugLog += " คิวนัดหมายที่มีอยู่ ไม่ตรงกับวันที่สร้างอัตโนมัติเลย (60 วันเริ่ม 21 ก.ค.);";
      } else {
        sheet3.getRange(5, 2, 1, morningRow.length).setValues([morningRow]);
        sheet3.getRange(6, 2, 1, afternoonRow.length).setValues([afternoonRow]);
        sheet3.getRange(7, 2, 1, detailsRow.length).setValues([detailsRow]);
        debugLog += " สร้างตาราง 60 วัน และอัปเดตคิวสำเร็จ (" + matchedDates + " วัน);";
      }
    }

    return ContentService.createTextOutput(JSON.stringify({ "status": "success", "message": "อัปเดตข้อมูลสำเร็จ." + debugLog })).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": error.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}
`;
