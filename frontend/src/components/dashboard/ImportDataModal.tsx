import { useState, useRef } from 'react';
import { X, Upload, FileText, AlertCircle, CheckCircle, Search } from 'lucide-react';
import { importService } from '../../services/importService';

interface ImportDataModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TeamMember {
  firstName: string;
  lastName: string;
}

interface TeamData {
  index: number;
  teamName: string;
  school: string;
  members: TeamMember[];
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  data: TeamData[];
  summary: {
    totalRows: number;
    validRows: number;
    invalidRows: number;
    totalStudents: number;
  };
}

const ImportDataModal = ({ isOpen, onClose }: ImportDataModalProps) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [importResult, setImportResult] = useState<{
    summary: {
      totalRows: number;
      schoolsCreated: number;
      teamsCreated: number;
      studentsCreated: number;
      errors: string[];
    };
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      
      // ตรวจสอบประเภทไฟล์
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        // ตรวจสอบขนาดไฟล์ (10MB)
        if (file.size > 10 * 1024 * 1024) {
          alert('ขนาดไฟล์ใหญ่เกินไป (สูงสุด 10MB)');
          return;
        }
        
        setSelectedFile(file);
        setValidationResult(null); // รีเซ็ตผลการตรวจสอบเมื่อเลือกไฟล์ใหม่
      } else {
        alert('กรุณาเลือกไฟล์ CSV เท่านั้น');
      }
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // ตรวจสอบประเภทไฟล์
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        // ตรวจสอบขนาดไฟล์ (10MB)
        if (file.size > 10 * 1024 * 1024) {
          alert('ขนาดไฟล์ใหญ่เกินไป (สูงสุด 10MB)');
          return;
        }
        
        setSelectedFile(file);
        setValidationResult(null); // รีเซ็ตผลการตรวจสอบเมื่อเลือกไฟล์ใหม่
      } else {
        alert('กรุณาเลือกไฟล์ CSV เท่านั้น');
      }
    }
  };

  const validateFile = async (file: File): Promise<ValidationResult> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const lines = text.split('\n').filter(line => line.trim() !== '');
        
        if (lines.length === 0) {
          resolve({
            isValid: false,
            errors: ['ไฟล์ว่างเปล่า'],
            warnings: [],
            data: [],
            summary: { totalRows: 0, validRows: 0, invalidRows: 0, totalStudents: 0 }
          });
          return;
        }

        // ตรวจสอบ header
        const expectedHeaders = ['index', 'team_name', 'school', 'first_name_1_thai', 'last_name_1_thai', 'first_name_2_thai', 'last_name_2_thai', 'first_name_3_thai', 'last_name_3_thai'];
        const rawHeader = lines[0].split(',');
        const header = Array.from({ length: expectedHeaders.length }, (_, index) => 
          rawHeader[index] ? rawHeader[index].trim() : ''
        );
        const headerErrors: string[] = [];
        
        if (header.length !== expectedHeaders.length) {
          headerErrors.push(`จำนวนคอลัมน์ไม่ถูกต้อง (คาดหวัง: ${expectedHeaders.length}, ได้รับ: ${header.length})`);
        }
        
        expectedHeaders.forEach((expected, index) => {
          if (header[index] !== expected) {
            headerErrors.push(`คอลัมน์ที่ ${index + 1} ควรเป็น "${expected}" แต่เป็น "${header[index]}"`);
          }
        });

        const errors: string[] = [...headerErrors];
        const warnings: string[] = [];
        const data: TeamData[] = [];
        const usedIndices = new Set<number>();
        let validRows = 0;
        let invalidRows = 0;
        let totalStudents = 0;

        // ตรวจสอบข้อมูลในแต่ละแถว
        for (let i = 1; i < lines.length; i++) {
          // Split CSV และจำกัดจำนวนคอลัมน์ให้เป็น 9
          const rawRow = lines[i].split(',');
          const row = Array.from({ length: expectedHeaders.length }, (_, index) => 
            rawRow[index] ? rawRow[index].trim() : ''
          );
          const rowErrors: string[] = [];
          
          if (row.length !== expectedHeaders.length) {
            rowErrors.push(`แถวที่ ${i + 1}: จำนวนคอลัมน์ไม่ถูกต้อง`);
          }
          
          // ตรวจสอบข้อมูลพื้นฐาน
          const indexNum = parseInt(row[0]);
          if (row[0] === '' || isNaN(indexNum) || indexNum <= 0) {
            rowErrors.push(`แถวที่ ${i + 1}: หมายเลขทีมไม่ถูกต้อง (ต้องเป็นตัวเลขมากกว่า 0)`);
          } else if (usedIndices.has(indexNum)) {
            rowErrors.push(`แถวที่ ${i + 1}: หมายเลขทีม ${indexNum} ซ้ำกับแถวอื่น`);
          } else {
            usedIndices.add(indexNum);
          }
          
          if (row[1] === '') {
            rowErrors.push(`แถวที่ ${i + 1}: ชื่อทีมไม่สามารถเป็นค่าว่างได้`);
          } else if (row[1].length > 100) {
            rowErrors.push(`แถวที่ ${i + 1}: ชื่อทีมยาวเกินไป (สูงสุด 100 ตัวอักษร)`);
          }
          
          if (row[2] === '') {
            rowErrors.push(`แถวที่ ${i + 1}: โรงเรียนไม่สามารถเป็นค่าว่างได้`);
          } else if (row[2].length > 255) {
            rowErrors.push(`แถวที่ ${i + 1}: ชื่อโรงเรียนยาวเกินไป (สูงสุด 255 ตัวอักษร)`);
          }

          // ตรวจสอบสมาชิกทีม
          const members: TeamMember[] = [];
          for (let j = 1; j <= 3; j++) {
            const firstName = row[2 + (j-1) * 2 + 1]?.trim(); // first_name_j_thai
            const lastName = row[2 + (j-1) * 2 + 2]?.trim();  // last_name_j_thai
            
            if (firstName && lastName && firstName !== '' && lastName !== '') {
              // ตรวจสอบความยาวของชื่อ
              if (firstName.length > 50) {
                rowErrors.push(`แถวที่ ${i + 1}: ชื่อสมาชิกคนที่ ${j} ยาวเกินไป (สูงสุด 50 ตัวอักษร)`);
              }
              if (lastName.length > 50) {
                rowErrors.push(`แถวที่ ${i + 1}: นามสกุลสมาชิกคนที่ ${j} ยาวเกินไป (สูงสุด 50 ตัวอักษร)`);
              }
              
              if (firstName.length <= 50 && lastName.length <= 50) {
                members.push({ firstName, lastName });
              }
            }
          }

          if (members.length === 0) {
            rowErrors.push(`แถวที่ ${i + 1}: ทีมต้องมีสมาชิกอย่างน้อย 1 คน`);
          }

          if (rowErrors.length > 0) {
            errors.push(...rowErrors);
            invalidRows++;
          } else {
            validRows++;
            totalStudents += members.length;
            data.push({
              index: parseInt(row[0]),
              teamName: row[1],
              school: row[2],
              members
            });
          }
        }

        resolve({
          isValid: errors.length === 0,
          errors,
          warnings,
          data,
          summary: {
            totalRows: lines.length - 1,
            validRows,
            invalidRows,
            totalStudents
          }
        });
      };
      reader.readAsText(file, 'UTF-8');
    });
  };

  const handleValidate = async () => {
    if (!selectedFile) return;
    
    setIsValidating(true);
    try {
      const result = await validateFile(selectedFile);
      setValidationResult(result);
    } catch (error) {
      console.error('Validation failed:', error);
      setValidationResult({
        isValid: false,
        errors: ['เกิดข้อผิดพลาดในการตรวจสอบไฟล์'],
        warnings: [],
        data: [],
        summary: { totalRows: 0, validRows: 0, invalidRows: 0, totalStudents: 0 }
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleImport = async () => {
    if (selectedFile && validationResult?.isValid) {
      setIsUploading(true);
      try {
        const result = await importService.importData(selectedFile);
        
        if (result.success && result.data) {
          // Import successful - show success modal
          setImportResult(result.data);
          setShowSuccessModal(true);
          // Don't close import modal yet, let user see the success modal first
        } else {
          // Import failed
          alert(`นำเข้าข้อมูลไม่สำเร็จ: ${result.error}`);
        }
      } catch (error) {
        console.error('Import failed:', error);
        alert('เกิดข้อผิดพลาดในการนำเข้าข้อมูล');
      } finally {
        setIsUploading(false);
      }
    }
  };

  const downloadTemplate = () => {
    const csvContent = "index,team_name,school,first_name_1_thai,last_name_1_thai,first_name_2_thai,last_name_2_thai,first_name_3_thai,last_name_3_thai\n1,ทีมตัวอย่างA,โรงเรียนตัวอย่าง,สมชาย,ใจดี,สมหญิง,รักดี,,\n2,ทีมตัวอย่างB,มหาวิทยาลัยตัวอย่าง,วิชัย,เก่งมาก,นิดา,สวยงาม,กานต์,ใจงาม\n3,ทีมตัวอย่างC,วิทยาลัยตัวอย่าง,ปิยะ,รักดี,,,,\n4,ทีมตัวอย่างD,โรงเรียนตัวอย่าง,มานะ,ขยัน,ปิยะ,รักดี,สมชาย,ใจดี\n5,ทีมตัวอย่างE,มหาวิทยาลัยตัวอย่าง,สมหญิง,รักเรียน,วิชัย,เก่งมาก,,";
    // เพิ่ม UTF-8 BOM เพื่อให้ Excel อ่านภาษาไทยได้ถูกต้อง
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'เทมเพลต_นำเข้าข้อมูลทีม.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Success Modal Component
  const SuccessModal = () => {
    if (!showSuccessModal || !importResult) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
          {/* Header */}
          <div className="flex items-center justify-center p-6 border-b border-gray-200">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>

          {/* Content */}
          <div className="p-6 text-center">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              นำเข้าข้อมูลสำเร็จ!
            </h3>
            <p className="text-gray-600 mb-6">
              ข้อมูลถูกนำเข้าสู่ระบบเรียบร้อยแล้ว
            </p>

            {/* Summary */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h4 className="text-sm font-medium text-gray-900 mb-3">สรุปผลการนำเข้า</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">ทั้งหมด:</span>
                  <span className="font-medium">{importResult.summary.totalRows} ทีม</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">โรงเรียน:</span>
                  <span className="font-medium text-blue-600">{importResult.summary.schoolsCreated} แห่ง</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">ทีม:</span>
                  <span className="font-medium text-green-600">{importResult.summary.teamsCreated} ทีม</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">นักเรียน:</span>
                  <span className="font-medium text-purple-600">{importResult.summary.studentsCreated} คน</span>
                </div>
              </div>
            </div>

            {/* Errors (if any) */}
            {importResult.summary.errors && importResult.summary.errors.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <h4 className="text-sm font-medium text-yellow-800 mb-2">ข้อผิดพลาด ({importResult.summary.errors.length} รายการ)</h4>
                <div className="text-xs text-yellow-700 max-h-32 overflow-y-auto">
                  {importResult.summary.errors.map((error: string, index: number) => (
                    <div key={index} className="mb-1">• {error}</div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-center p-6 border-t border-gray-200">
            <button
              onClick={() => {
                setShowSuccessModal(false);
                onClose(); // ปิด Import Modal ด้วย
                setSelectedFile(null);
                setValidationResult(null);
              }}
              className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
            >
              ตกลง
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Main Import Modal */}
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Import ข้อมูลทั้งหมด</h2>
            <p className="text-sm text-gray-600 mt-1">นำเข้าข้อมูลโรงเรียน ทีม และนักเรียนจากไฟล์ CSV</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <FileText className="w-5 h-5 text-blue-600 mt-0.5 mr-3" />
              <div>
                <h4 className="text-sm font-medium text-blue-900">รูปแบบไฟล์ CSV</h4>
                <p className="text-sm text-blue-700 mt-1">
                  ไฟล์ต้องมีคอลัมน์: <strong>index, team_name, school, first_name_1_thai, last_name_1_thai, first_name_2_thai, last_name_2_thai, first_name_3_thai, last_name_3_thai</strong>
                </p>
                <div className="mt-2 text-xs text-blue-600">
                  <strong>ตัวอย่าง:</strong> 1, ทีมตัวอย่างA, โรงเรียนตัวอย่าง, สมชาย, ใจดี, สมหญิง, รักดี, ,
                </div>
              </div>
            </div>
          </div>

          {/* File Upload Area */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragActive
                ? 'border-blue-500 bg-blue-50'
                : selectedFile
                ? 'border-green-500 bg-green-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileInput}
              className="hidden"
            />

            {selectedFile ? (
              <div className="space-y-4">
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">ไฟล์ที่เลือก</h3>
                  <p className="text-sm text-gray-600 mt-1">{selectedFile.name}</p>
                  <p className="text-xs text-gray-500">
                    ขนาด: {(selectedFile.size / 1024).toFixed(2)} KB
                  </p>
                </div>
                <button
                  onClick={() => setSelectedFile(null)}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  เลือกไฟล์ใหม่
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <Upload className="w-12 h-12 text-gray-400 mx-auto" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    ลากไฟล์ CSV มาวางที่นี่
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    หรือ <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-blue-600 hover:text-blue-700 font-medium"
                    >
                      คลิกเพื่อเลือกไฟล์
                    </button>
                  </p>
                </div>
                <p className="text-xs text-gray-500">
                  รองรับไฟล์ CSV ขนาดไม่เกิน 10MB
                </p>
              </div>
            )}
          </div>

          {/* Validation Section */}
          {selectedFile && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-gray-50 rounded-lg p-4">
                <div className="flex items-center">
                  <Search className="w-5 h-5 text-gray-500 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">ตรวจสอบข้อมูล</p>
                    <p className="text-xs text-gray-600">ตรวจสอบความถูกต้องของข้อมูลก่อนนำเข้า</p>
                  </div>
                </div>
                <button
                  onClick={handleValidate}
                  disabled={isValidating}
                  className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {isValidating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>กำลังตรวจสอบ...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>ตรวจสอบข้อมูล</span>
                    </>
                  )}
                </button>
              </div>

              {/* Validation Results */}
              {validationResult && (
                <div className={`border rounded-lg p-4 ${
                  validationResult.isValid 
                    ? 'border-green-200 bg-green-50' 
                    : 'border-red-200 bg-red-50'
                }`}>
                  <div className="flex items-start">
                    {validationResult.isValid ? (
                      <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 mr-3" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 mr-3" />
                    )}
                    <div className="flex-1">
                      <h4 className={`text-sm font-medium ${
                        validationResult.isValid ? 'text-green-900' : 'text-red-900'
                      }`}>
                        {validationResult.isValid ? 'ข้อมูลถูกต้อง' : 'พบข้อผิดพลาด'}
                      </h4>
                      
                      {/* Summary */}
                      <div className="mt-2 text-xs">
                        <p className={validationResult.isValid ? 'text-green-700' : 'text-red-700'}>
                          <strong>สรุป:</strong> ทั้งหมด {validationResult.summary.totalRows} ทีม, 
                          ถูกต้อง {validationResult.summary.validRows} ทีม, 
                          ผิดพลาด {validationResult.summary.invalidRows} ทีม,
                          รวมสมาชิก {validationResult.summary.totalStudents} คน
                        </p>
                      </div>

                      {/* Errors */}
                      {validationResult.errors.length > 0 && (
                        <div className="mt-3">
                          <p className="text-xs font-medium text-red-800 mb-2">ข้อผิดพลาด:</p>
                          <ul className="text-xs text-red-700 space-y-1 max-h-32 overflow-y-auto">
                            {validationResult.errors.map((error, index) => (
                              <li key={index} className="flex items-start">
                                <span className="text-red-500 mr-2">•</span>
                                <span>{error}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Warnings */}
                      {validationResult.warnings.length > 0 && (
                        <div className="mt-3">
                          <p className="text-xs font-medium text-yellow-800 mb-2">คำเตือน:</p>
                          <ul className="text-xs text-yellow-700 space-y-1">
                            {validationResult.warnings.map((warning, index) => (
                              <li key={index} className="flex items-start">
                                <span className="text-yellow-500 mr-2">•</span>
                                <span>{warning}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Template Download */}
          <div className="flex items-center justify-between bg-gray-50 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-gray-500 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">ต้องการเทมเพลต?</p>
                <p className="text-xs text-gray-600">ดาวน์โหลดไฟล์ตัวอย่างเพื่อดูรูปแบบ</p>
              </div>
            </div>
            <button
              onClick={downloadTemplate}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2"
            >
              <FileText className="w-4 h-4" />
              <span>ดาวน์โหลดเทมเพลต</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleImport}
            disabled={!selectedFile || isUploading || !validationResult?.isValid}
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            title={!validationResult?.isValid ? 'กรุณาตรวจสอบข้อมูลก่อนนำเข้า' : ''}
          >
            {isUploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>กำลังนำเข้า...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>นำเข้าข้อมูล</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>

    {/* Success Modal */}
    <SuccessModal />
    </>
  );
};

export default ImportDataModal;
