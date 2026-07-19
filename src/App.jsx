import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileDown, RefreshCcw, FileJson, CheckCircle2, Files, FileArchive, Eye, X, Edit3, Save, Printer, FileText, FileSpreadsheet, Heart } from 'lucide-react';
import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import { generatePdfBlob } from './utils/pdfGenerator';
import DocumentPreview from './components/DocumentPreview';
import DocumentEditor from './components/DocumentEditor';
import { generateDocxBlob } from './utils/docxGenerator';
import { generateNilaiDocxBlob } from './utils/nilaiGenerator';
import { parseExcel } from './utils/excelParser';
import { Analytics } from '@vercel/analytics/react';
import { downloadSampleSingleJson, downloadSampleBatchJson, downloadSampleExcel } from './utils/sampleGenerator';
import './index.css';

// Sample data to be used when "Use Sample" is clicked
import sampleDataRaw from '../data_contoh.json';

function App() {
  const [jsonFiles, setJsonFiles] = useState([]);
  const [error, setError] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // State untuk modal preview
  const [previewModalData, setPreviewModalData] = useState(null);
  const [previewModalIndex, setPreviewModalIndex] = useState(null); 
  
  // Toggle antara preview visual atau form edit (false = Preview, true = Edit)
  const [isEditing, setIsEditing] = useState(false);
  const [isBatchEditingGeneral, setIsBatchEditingGeneral] = useState(false);
  const [documentMode, setDocumentMode] = useState('absensi'); // 'absensi' or 'nilai'
  const [selectedGrades, setSelectedGrades] = useState([]);
  const [showSupportModal, setShowSupportModal] = useState(false);

  // Print & PDF Mount
  const [printMountData, setPrintMountData] = useState(null);
  const printMountRef = useRef(null);

  const fileInputRef = useRef(null);

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setError(null);
    const parsedFiles = [];
    const errors = [];

    for (const file of files) {
      try {
        const ext = file.name.split('.').pop().toLowerCase();
        
        if (ext === 'json') {
          const text = await file.text();
          const parsed = JSON.parse(text);
          
          if (Array.isArray(parsed)) {
            // Jika json adalah array (batch mode)
            parsed.forEach((item, index) => {
              try {
                validateData(item);
                parsedFiles.push({ fileName: `${file.name} (Kelas ${item.kelas})`, data: item });
              } catch (err) {
                errors.push(`${file.name} - Index ${index}: ${err.message}`);
              }
            });
          } else {
            // Jika single json
            validateData(parsed);
            parsedFiles.push({ fileName: file.name, data: parsed });
          }
        } else if (ext === 'xls' || ext === 'xlsx') {
          // Membaca file excel
          const arrayBuffer = await file.arrayBuffer();
          const classes = await parseExcel(arrayBuffer);
          
          if (classes.length === 0) {
            errors.push(`${file.name}: Tidak ditemukan data kelas yang valid.`);
          } else {
            classes.forEach((item) => {
              parsedFiles.push({ fileName: `${file.name} (Kelas ${item.kelas})`, data: item });
            });
          }
        } else {
          errors.push(`${file.name}: Format tidak didukung.`);
        }
      } catch (err) {
        errors.push(`${file.name}: ${err.message}`);
      }
    }

    if (errors.length > 0) {
      setError(`Beberapa file gagal diproses:\n${errors.join('\n')}`);
    }

    if (parsedFiles.length > 0) {
      setJsonFiles(parsedFiles);
    }
    
    // Reset file input so the same files can be uploaded again if needed
    e.target.value = null;
  };

  const loadSampleData = () => {
    try {
      validateData(sampleDataRaw);
      setJsonFiles([{ fileName: 'data_contoh.json', data: sampleDataRaw }]);
      setError(null);
    } catch (err) {
      setError('Sample data error: ' + err.message);
    }
  };

  // Remove the old downloadSampleFormat to use sampleGenerator instead

  const validateData = (data) => {
    const required = ["semester", "ta", "kelas", "nama"];
    for (const key of required) {
      if (!data[key]) {
        throw new Error(`Field wajib "${key}" kosong.`);
      }
    }
    if (!Array.isArray(data.nama) || data.nama.length === 0) {
      throw new Error('Field "nama" harus berisi array nama siswa.');
    }
  };

  const handleReset = () => {
    setJsonFiles([]);
    setError(null);
    setSelectedGrades([]);
    setPreviewModalData(null);
    setPreviewModalIndex(null);
    setIsEditing(false);
    setIsBatchEditingGeneral(false);
  };

  // --- FUNGSI HELPER UNTUK GROUPING ---
  const groupFilesByGrade = (files) => {
    const groups = {};
    files.forEach((fileObj) => {
      // Ambil angka pertama dari nama kelas sebagai "Tingkat"
      const match = String(fileObj.data.kelas).match(/\d+/);
      const gradeLevel = match ? match[0] : 'Lainnya';
      
      if (!groups[gradeLevel]) {
        groups[gradeLevel] = [];
      }
      groups[gradeLevel].push(fileObj);
    });
    
    // Urutkan kelas di dalam masing-masing grup (misal: 1A, 1B, 1C)
    Object.keys(groups).forEach(key => {
      groups[key].sort((a, b) => String(a.data.kelas).localeCompare(String(b.data.kelas)));
    });
    return groups;
  };

  const handleDownloadSingle = async (fileData) => {
    setIsGenerating(true);
    try {
      const docData = fileData.data;
      const docName = documentMode === 'absensi' 
        ? `Absensi_Siswa_Kelas_${String(docData.kelas).replace(/\s+/g, "")}.docx`
        : `Daftar_Nilai_Kelas_${String(docData.kelas).replace(/\s+/g, "")}.docx`;
        
      const blob = documentMode === 'absensi' 
        ? await generateDocxBlob(docData)
        : await generateNilaiDocxBlob(docData);
        
      saveAs(blob, docName);
    } catch (err) {
      setError(`Gagal membuat dokumen (${documentMode}): ` + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadCombined = async (filesInGrade, gradeLevel) => {
    setIsGenerating(true);
    try {
      const allClassData = filesInGrade.map(f => f.data);
      const docName = documentMode === 'absensi'
        ? `Absensi_Siswa_Kelas_${gradeLevel}_Gabungan.docx`
        : `Daftar_Nilai_Kelas_${gradeLevel}_Gabungan.docx`;
        
      const blob = documentMode === 'absensi'
        ? await generateDocxBlob(allClassData)
        : await generateNilaiDocxBlob(allClassData);
        
      saveAs(blob, docName);
    } catch (err) {
      setError(`Gagal membuat dokumen gabungan (${documentMode}): ` + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadBatchZip = async (mode = 'separated') => {
    if (jsonFiles.length === 0) return;
    setIsGenerating(true);
    
    try {
      const zip = new JSZip();
      
      if (mode === 'separated') {
        for (const fileObj of jsonFiles) {
          const docData = fileObj.data;
          const blob = documentMode === 'absensi' 
            ? await generateDocxBlob(docData)
            : await generateNilaiDocxBlob(docData);
          const docName = documentMode === 'absensi'
            ? `Absensi_Siswa_Kelas_${String(docData.kelas).replace(/\s+/g, "")}.docx`
            : `Daftar_Nilai_Kelas_${String(docData.kelas).replace(/\s+/g, "")}.docx`;
          zip.file(docName, blob);
        }
      } else if (mode === 'combined') {
        const groups = groupFilesByGrade(jsonFiles);
        for (const [grade, filesInGrade] of Object.entries(groups)) {
          const allClassData = filesInGrade.map(f => f.data);
          const blob = documentMode === 'absensi'
            ? await generateDocxBlob(allClassData)
            : await generateNilaiDocxBlob(allClassData);
          const docName = documentMode === 'absensi'
            ? `Absensi_Siswa_Kelas_${grade}_Gabungan.docx`
            : `Daftar_Nilai_Kelas_${grade}_Gabungan.docx`;
          zip.file(docName, blob);
        }
      }
      
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const prefix = documentMode === 'absensi' ? 'Absensi' : 'Nilai';
      saveAs(zipBlob, `${prefix}_Batch_${mode === 'combined' ? 'Gabung_Per_Tingkat' : 'Terpisah'}.zip`);
    } catch (err) {
      setError(`Gagal membuat file batch ZIP (${documentMode}): ` + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrintSingle = (fileObj) => {
    setPrintMountData(fileObj.data);
    setTimeout(() => {
      window.print();
      // Memberi sedikit waktu sebelum menghapus mount
      setTimeout(() => setPrintMountData(null), 1000);
    }, 500);
  };

  const openPreviewModal = (fileObj, index) => {
    setPreviewModalData(fileObj.data);
    setPreviewModalIndex(index);
    setIsEditing(false);
  };

  const handleModalDataChange = (newData) => {
    setPreviewModalData(newData);
  };

  const handleSaveEdit = (newData) => {
    const updatedFiles = [...jsonFiles];
    
    // Jika sedang di modal batch mode
    if (previewModalIndex !== null) {
      updatedFiles[previewModalIndex].data = newData;
      setPreviewModalData(newData);
    } else {
      // Jika di mode single file
      updatedFiles[0].data = newData;
    }
    
    setJsonFiles(updatedFiles);
    setIsEditing(false); // kembali ke preview
  };

  const handleSaveBatchEditGeneral = (newData) => {
    const updatedFiles = jsonFiles.map(fileObj => ({
      ...fileObj,
      data: {
        ...fileObj.data,
        semester: newData.semester,
        ta: newData.ta,
        kota: newData.kota,
        tanggal_ttd: newData.tanggal_ttd,
        kepala_sekolah: newData.kepala_sekolah,
        guru_mapel: newData.guru_mapel
      }
    }));
    
    setJsonFiles(updatedFiles);
    setIsBatchEditingGeneral(false);
  };

  // Tutup modal saat tombol ESC ditekan
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (previewModalData) {
          setPreviewModalData(null);
        }
        if (isBatchEditingGeneral) {
          setIsBatchEditingGeneral(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewModalData, isBatchEditingGeneral]);

  const toggleGradeFilter = (grade) => {
    setSelectedGrades(prev => {
      if (prev.includes(grade)) return prev.filter(g => g !== grade);
      return [...prev, grade];
    });
  };

  const groupedFiles = jsonFiles.length > 1 ? groupFilesByGrade(jsonFiles) : {};
  const availableGrades = Object.keys(groupedFiles).sort((a,b) => a.localeCompare(b, undefined, {numeric: true}));
  const visibleGrades = selectedGrades.length > 0 ? availableGrades.filter(g => selectedGrades.includes(g)) : availableGrades;

  return (
    <div className="app-container">
      {/* Modal Preview & Edit */}
      {previewModalData && (
        <div className="modal-overlay" onClick={() => setPreviewModalData(null)}>
          <div className="modal-content preview-modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h3>{isEditing ? 'Edit Data Kelas' : `Preview ${documentMode === 'absensi' ? 'Absensi' : 'Daftar Nilai'} (${previewModalData.kelas})`}</h3>
            <div className="modal-actions">
              <button className="btn btn-outline btn-sm" onClick={() => setIsEditing(!isEditing)}>
                {isEditing ? <><Eye size={16}/> Lihat Preview</> : <><Edit3 size={16}/> Edit Data</>}
              </button>
              <button className="close-btn" onClick={() => setPreviewModalData(null)} style={{marginLeft: '0.5rem'}}>
                <X size={24} />
              </button>
            </div>
          </div>
          <div className="modal-body p-6" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1, minHeight: 0, overflow: isEditing ? 'auto' : 'hidden' }}>
            {isEditing ? (
              <DocumentEditor initialData={previewModalData} onSave={handleSaveEdit} />
            ) : (
              <div style={{ flex: 1, overflow: 'auto', border: '1px solid #e2e8f0', borderRadius: '4px' }}>
                <DocumentPreview data={previewModalData} mode={documentMode} />
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Modal Batch Edit General */}
      {isBatchEditingGeneral && jsonFiles.length > 0 && (
        <div className="modal-overlay" onClick={() => setIsBatchEditingGeneral(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Informasi Umum (Semua Kelas)</h3>
              <div className="modal-actions">
                <button className="close-btn" onClick={() => setIsBatchEditingGeneral(false)} style={{marginLeft: '0.5rem'}}>
                  <X size={24} />
                </button>
              </div>
            </div>
            <div className="modal-body p-6">
              <DocumentEditor 
                initialData={jsonFiles[0].data} 
                onSave={handleSaveBatchEditGeneral} 
                isBatchMode={true} 
              />
            </div>
          </div>
        </div>
      )}

      <header className="app-header">
        <div className="header-content">
          <div className="logo-section">
            <div className="logo-icon">
              <CheckCircle2 size={28} />
            </div>
            <h1>Absensi Maker</h1>
          </div>
          <p>Generate format dokumen daftar hadir siswa secara otomatis.</p>
        </div>
      </header>

      <main className="main-content">
        {error && (
          <div className="error-message" style={{ whiteSpace: 'pre-wrap' }}>
            {error}
          </div>
        )}

        {jsonFiles.length === 0 ? (
          <div className="upload-section glass-panel">
            <div className="upload-box" onClick={() => fileInputRef.current.click()}>
              <Upload size={48} className="upload-icon" />
              <h3>Upload File JSON / Excel</h3>
              <p>Klik atau seret file `data.json` atau Excel (.xls/.xlsx) ke area ini (Bisa pilih banyak file sekaligus)</p>
              <input
                type="file"
                accept=".json, .xls, .xlsx, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                multiple
                ref={fileInputRef}
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </div>
            <div className="divider">
              <span>ATAU BUTUH TEMPLATE?</span>
            </div>
            
            <div className="sample-download-section">
              <p style={{ textAlign: 'center', marginBottom: '1rem', color: '#64748b', fontSize: '0.9rem' }}>
                Unduh kerangka data di bawah ini, isi datanya, lalu unggah ke atas.
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="btn btn-outline load-sample-btn" onClick={downloadSampleSingleJson}>
                  <FileJson size={18} />
                  JSON (1 Kelas)
                </button>
                <button className="btn btn-outline load-sample-btn" onClick={downloadSampleBatchJson}>
                  <Files size={18} />
                  JSON (Banyak Kelas)
                </button>
                <button className="btn btn-outline load-sample-btn" onClick={downloadSampleExcel}>
                  <FileSpreadsheet size={18} />
                  Excel (.xlsx)
                </button>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem' }}>
                <button className="btn btn-secondary btn-sm load-sample-btn" onClick={loadSampleData}>
                  <FileJson size={16} />
                  Atau langsung coba contoh bawaan
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="preview-section fade-in">
            
            {/* Document Mode Selector */}
            {jsonFiles.length > 0 && (
              <div className="mode-selector-wrapper" style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
                <div className="mode-selector" style={{ display: 'inline-flex', background: '#f1f5f9', borderRadius: '8px', padding: '0.25rem' }}>
                  <button 
                    className={`btn btn-sm ${documentMode === 'absensi' ? 'btn-primary' : ''}`}
                    style={documentMode === 'absensi' ? {} : { background: 'transparent', color: '#64748b', border: 'none', boxShadow: 'none' }}
                    onClick={() => setDocumentMode('absensi')}
                  >
                    Format Absensi
                  </button>
                  <button 
                    className={`btn btn-sm ${documentMode === 'nilai' ? 'btn-primary' : ''}`}
                    style={documentMode === 'nilai' ? {} : { background: 'transparent', color: '#64748b', border: 'none', boxShadow: 'none' }}
                    onClick={() => setDocumentMode('nilai')}
                  >
                    Format Daftar Nilai
                  </button>
                </div>
              </div>
            )}

            {/* Global Action Bar */}
            <div className="action-bar glass-panel">
              <div className="action-bar-left" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <h3 style={{ margin: 0 }}>
                  Daftar Dokumen yang Akan Dibuat
                </h3>
              </div>
              
              <div className="action-bar-right" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <span className="badge">
                  {jsonFiles.length === 1 ? 'SINGLE MODE' : 'BATCH MODE'}
                </span>
                <button className="btn btn-outline" onClick={handleReset}>
                  <RefreshCcw size={18} />
                  Reset
                </button>
                {jsonFiles.length === 1 ? (
                  <>
                    <button className="btn btn-outline" onClick={() => handleDownloadSingle(jsonFiles[0])} disabled={isGenerating}>
                      <FileDown size={20} /> Download DOCX
                    </button>
                    {/* Print disabled for now
                    <button className="btn btn-primary" onClick={() => handlePrintSingle(jsonFiles[0])} disabled={isGenerating}>
                      <Printer size={20} /> Print
                    </button>
                    */}
                  </>
                ) : (
                  <>
                    <button className="btn btn-secondary" onClick={() => setIsBatchEditingGeneral(true)} disabled={isGenerating}>
                      <Edit3 size={20} /> Edit Umum
                    </button>
                    <button className="btn btn-outline" onClick={() => handleDownloadBatchZip('separated')} disabled={isGenerating}>
                      <FileArchive size={20} /> ZIP (Pisah)
                    </button>
                    <button className="btn btn-primary" onClick={() => handleDownloadBatchZip('combined')} disabled={isGenerating}>
                      <FileArchive size={20} /> ZIP (Gabung)
                    </button>
                  </>
                )}
              </div>
            </div>

            {jsonFiles.length === 1 ? (
              <div className="preview-wrapper glass-panel">
                <div className="preview-header-bar">
                  <h3>
                    {isEditing ? `Edit Data - Kelas ${jsonFiles[0].data.kelas}` : `Preview Dokumen - Kelas ${jsonFiles[0].data.kelas}`}
                  </h3>
                  <div>
                    <button className="btn btn-secondary btn-sm" onClick={() => setIsEditing(!isEditing)}>
                      {isEditing ? <><Eye size={16}/> Lihat Preview</> : <><Edit3 size={16}/> Edit Data</>}
                    </button>
                  </div>
                </div>
                <div className="p-4" style={{ padding: isEditing ? '1.5rem' : '0' }}>
                  {isEditing ? (
                    <DocumentEditor initialData={jsonFiles[0].data} onSave={handleSaveEdit} />
                  ) : (
                    <DocumentPreview data={jsonFiles[0].data} mode={documentMode} />
                  )}
                </div>
              </div>
            ) : (
              <div className="batch-list-wrapper glass-panel fade-in">
                <div className="preview-header-bar">
                  <h3>Daftar Dokumen yang Akan Dibuat</h3>
                  <span className="badge">Batch Mode</span>
                </div>
                
                {/* Filter Tingkat Kelas */}
                <div className="grade-filter-container glass-panel" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600 }}>Tampilkan Tingkat:</span>
                  <button 
                    className={`btn btn-sm ${selectedGrades.length === 0 ? 'btn-primary' : 'btn-outline'}`}
                    style={{ borderRadius: '20px' }}
                    onClick={() => setSelectedGrades([])}
                  >
                    Semua
                  </button>
                  {availableGrades.map(grade => (
                    <button 
                      key={grade}
                      className={`btn btn-sm ${selectedGrades.includes(grade) ? 'btn-primary' : 'btn-outline'}`}
                      style={{ borderRadius: '20px' }}
                      onClick={() => toggleGradeFilter(grade)}
                    >
                      Kelas {grade}
                    </button>
                  ))}
                </div>

                <div className="batch-list">
                  {visibleGrades.map((grade, groupIdx) => {
                    const filesInGrade = groupedFiles[grade];
                    return (
                      <div key={groupIdx} className="batch-group" style={{ marginBottom: '1.5rem' }}>
                      <div className="batch-group-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0.5rem' }}>
                        <h4 style={{ margin: 0, color: '#334155' }}>
                          Tingkat Kelas {grade} <span className="badge" style={{ marginLeft: '0.5rem', backgroundColor: '#e2e8f0', color: '#475569' }}>{filesInGrade.length} Kelas</span>
                        </h4>
                        <button 
                          className="btn btn-primary btn-sm" 
                          onClick={() => handleDownloadCombined(filesInGrade, grade)}
                          disabled={isGenerating}
                          title="Download 1 file DOCX berisi semua kelas ini"
                        >
                          <FileDown size={16} /> Download Gabung
                        </button>
                      </div>
                      
                      <div className="batch-group-items" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {filesInGrade.map((fileObj, idx) => {
                          const originalIndex = jsonFiles.indexOf(fileObj);
                          return (
                            <div className="batch-item" key={idx}>
                              <div className="batch-item-icon">
                                <FileJson size={20} className="text-primary" />
                              </div>
                              <div className="batch-item-details">
                                <h4>Kelas {fileObj.data.kelas} {fileObj.data.guru ? `- ${fileObj.data.guru}` : ''}</h4>
                                <p>{fileObj.fileName} • TA. {fileObj.data.ta} • Semester {fileObj.data.semester}</p>
                              </div>
                              <div className="batch-item-actions">
                                <span className="status-badge success">{fileObj.data.nama.length} Siswa</span>
                                
                                <button 
                                  className="btn btn-outline btn-sm" 
                                  onClick={() => openPreviewModal(fileObj, originalIndex)}
                                  title="Lihat Preview & Edit"
                                >
                                  <Eye size={18} />
                                </button>

                                <button 
                                  className="btn btn-outline btn-sm" 
                                  onClick={() => handleDownloadSingle(fileObj)}
                                  title="Download DOCX Kelas Ini Saja"
                                >
                                  <FileDown size={18} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Hidden Mount for Print and PDF Generation */}
      {printMountData && (
        <div id="print-mount" ref={printMountRef}>
          <DocumentPreview data={printMountData} />
        </div>
      )}

      {/* Support Floating Action Button */}
      <button 
        className="fab-support" 
        onClick={() => setShowSupportModal(true)}
        title="Dukung Pengembangan Alat Ini"
      >
        <Heart fill="currentColor" size={24} />
      </button>

      {/* Support Modal */}
      {showSupportModal && (
        <div className="support-modal-overlay" onClick={() => setShowSupportModal(false)}>
          <div className="support-modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-support-btn" onClick={() => setShowSupportModal(false)}>
              <X size={20} />
            </button>
            <div className="support-header">
              <h2><Heart color="#ef4444" fill="#ef4444" size={24} /> Dukung Kami</h2>
            </div>
            <div className="support-body">
              <p style={{ color: '#475569', marginBottom: '1.5rem', lineHeight: '1.5' }}>
                Terima kasih telah menggunakan <b>Absensi Maker</b>! Bantuan Anda sangat berharga untuk terus mengembangkan berbagai inovasi (*tools*) yang mempermudah aktivitas para tenaga pengajar di Indonesia.
              </p>
              
              <div className="qris-container">
                <img 
                  src="/qris.jpeg" 
                  alt="QRIS Support" 
                  className="qris-image" 
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<div style="padding: 20px; color: #64748b; background: #f8fafc; border-radius: 8px;">Silakan tempatkan file gambar <b>qris.jpeg</b> di dalam folder <b>public/</b> untuk menampilkan QR Code Anda.</div>';
                  }}
                />
              </div>
              
              <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: 0 }}>
                Dukungan sekecil apa pun akan menjadi semangat besar bagi kami.
              </p>
            </div>
          </div>
        </div>
      )}

      <Analytics />
    </div>
  );
}

export default App;
