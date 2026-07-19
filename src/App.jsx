import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileDown, RefreshCcw, FileJson, CheckCircle2, Files, FileArchive, Eye, X, Edit3, Save, Printer, FileText } from 'lucide-react';
import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import { generatePdfBlob } from './utils/pdfGenerator';
import DocumentPreview from './components/DocumentPreview';
import DocumentEditor from './components/DocumentEditor';
import { generateDocxBlob } from './utils/docxGenerator';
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
        const text = await file.text();
        const parsed = JSON.parse(text);
        validateData(parsed);
        parsedFiles.push({ fileName: file.name, data: parsed });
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

  const downloadSampleFormat = () => {
    const blob = new Blob([JSON.stringify(sampleDataRaw, null, 2)], { type: 'application/json' });
    saveAs(blob, 'format_contoh.json');
  };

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
    setPreviewModalData(null);
    setPreviewModalIndex(null);
    setIsEditing(false);
  };

  const handleDownloadSingle = async (fileData) => {
    setIsGenerating(true);
    try {
      const blob = await generateDocxBlob(fileData.data);
      const outName = `Absensi_Siswa_Kelas_${String(fileData.data.kelas).replace(/\\s+/g, "")}.docx`;
      saveAs(blob, outName);
    } catch (err) {
      setError('Gagal membuat dokumen: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadBatchZip = async (format = 'docx') => {
    if (jsonFiles.length === 0) return;
    setIsGenerating(true);
    
    try {
      const zip = new JSZip();
      
      if (format === 'docx') {
        for (const fileObj of jsonFiles) {
          const docData = fileObj.data;
          const blob = await generateDocxBlob(docData);
          const docName = `Absensi_Siswa_Kelas_${String(docData.kelas).replace(/\s+/g, "")}.docx`;
          zip.file(docName, blob);
        }
      } else if (format === 'pdf') {
        for (const fileObj of jsonFiles) {
          const docData = fileObj.data;
          const blob = await generatePdfBlob(docData);
          const docName = `Absensi_Siswa_Kelas_${String(docData.kelas).replace(/\s+/g, "")}.pdf`;
          zip.file(docName, blob);
        }
      }
      
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveAs(zipBlob, `Absensi_Batch_${format.toUpperCase()}.zip`);
    } catch (err) {
      setError('Gagal membuat file batch ZIP: ' + err.message);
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

  const handleDownloadPDFSingle = async (fileObj) => {
    try {
      setIsGenerating(true);
      const blob = await generatePdfBlob(fileObj.data);
      const docName = `Absensi_Siswa_Kelas_${String(fileObj.data.kelas).replace(/\s+/g, "")}.pdf`;
      saveAs(blob, docName);
    } catch (err) {
      setError('Gagal membuat PDF: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (jsonFiles.length === 1) {
      handleDownloadSingle(jsonFiles[0]);
    } else if (jsonFiles.length > 1) {
      handleDownloadBatchZip('docx');
    }
  };

  const openPreviewModal = (fileObj, index) => {
    setPreviewModalData(fileObj.data);
    setPreviewModalIndex(index);
    setIsEditing(false);
  };

  const closePreviewModal = () => {
    setPreviewModalData(null);
    setPreviewModalIndex(null);
    setIsEditing(false);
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

  return (
    <div className="app-container">
      {/* Modal Preview & Edit */}
      {previewModalData && (
        <div className="modal-overlay" onClick={closePreviewModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {isEditing ? `Edit Data - Kelas ${previewModalData.kelas}` : `Preview Dokumen - Kelas ${previewModalData.kelas}`}
              </h3>
              <div className="modal-actions">
                <button className="btn btn-outline btn-sm" onClick={() => setIsEditing(!isEditing)}>
                  {isEditing ? <><Eye size={16}/> Lihat Preview</> : <><Edit3 size={16}/> Edit Data</>}
                </button>
                {!isEditing && (
                  <>
                    <button className="btn btn-outline btn-sm" onClick={() => handleDownloadSingle({data: previewModalData})} title="Download DOCX">
                      <FileDown size={16} />
                    </button>
                    {/* PDF disabled for now
                    <button className="btn btn-outline btn-sm" onClick={() => handleDownloadPDFSingle({data: previewModalData})} title="Download PDF">
                      <FileText size={16} />
                    </button>
                    */}
                    {/* Print disabled for now
                    <button className="btn btn-primary btn-sm" onClick={() => handlePrintSingle({data: previewModalData})} title="Print Langsung">
                      <Printer size={16} />
                    </button>
                    */}
                  </>
                )}
                <button className="close-btn" onClick={closePreviewModal} style={{marginLeft: '0.5rem'}}>
                  <X size={24} />
                </button>
              </div>
            </div>
            <div className="modal-body p-6">
              {isEditing ? (
                <DocumentEditor initialData={previewModalData} onSave={handleSaveEdit} />
              ) : (
                <DocumentPreview data={previewModalData} />
              )}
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
              <h3>Upload File JSON</h3>
              <p>Klik atau seret file `data.json` ke area ini (Bisa pilih banyak file sekaligus)</p>
              <input
                type="file"
                accept=".json"
                multiple
                ref={fileInputRef}
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </div>
            <div className="divider">
              <span>ATAU</span>
            </div>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary load-sample-btn" onClick={loadSampleData}>
                <FileJson size={20} />
                Gunakan Sample Data
              </button>
              <button className="btn btn-outline load-sample-btn" onClick={downloadSampleFormat}>
                <FileDown size={20} />
                Download Format JSON
              </button>
            </div>
          </div>
        ) : (
          <div className="preview-section fade-in">
            <div className="action-bar glass-panel">
              <div className="file-info">
                {jsonFiles.length === 1 ? (
                  <>
                    <FileJson className="text-primary" size={24} />
                    <div>
                      <strong>Data Aktif:</strong> Kelas {jsonFiles[0].data.kelas} (Semester {jsonFiles[0].data.semester})
                    </div>
                  </>
                ) : (
                  <>
                    <Files className="text-primary" size={24} />
                    <div>
                      <strong>Batch Mode:</strong> {jsonFiles.length} file berhasil dimuat
                    </div>
                  </>
                )}
              </div>
              <div className="action-buttons">
                <button className="btn btn-outline" onClick={handleReset}>
                  <RefreshCcw size={18} />
                  Reset
                </button>
                {jsonFiles.length === 1 ? (
                  <>
                    <button className="btn btn-outline" onClick={() => handleDownloadSingle(jsonFiles[0])} disabled={isGenerating}>
                      <FileDown size={20} /> DOCX
                    </button>
                    {/* PDF disabled for now
                    <button className="btn btn-outline" onClick={() => handleDownloadPDFSingle(jsonFiles[0])} disabled={isGenerating}>
                      <FileText size={20} /> PDF
                    </button>
                    */}
                    {/* Print disabled for now
                    <button className="btn btn-primary" onClick={() => handlePrintSingle(jsonFiles[0])} disabled={isGenerating}>
                      <Printer size={20} /> Print
                    </button>
                    */}
                  </>
                ) : (
                  <>
                    <button className="btn btn-primary" onClick={() => handleDownloadBatchZip('docx')} disabled={isGenerating}>
                      <FileArchive size={20} /> {isGenerating ? 'Memproses...' : 'ZIP (DOCX)'}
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
                    <DocumentPreview data={jsonFiles[0].data} />
                  )}
                </div>
              </div>
            ) : (
              <div className="batch-list-wrapper glass-panel fade-in">
                <div className="preview-header-bar">
                  <h3>Daftar Dokumen yang Akan Dibuat</h3>
                  <span className="badge">Batch Mode</span>
                </div>
                <div className="batch-list">
                  {jsonFiles.map((fileObj, idx) => (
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
                          onClick={() => openPreviewModal(fileObj, idx)}
                          title="Lihat Preview & Edit"
                        >
                          <Eye size={18} />
                        </button>

                        <button 
                          className="btn btn-outline btn-sm" 
                          onClick={() => handleDownloadSingle(fileObj)}
                          title="Download DOCX"
                        >
                          <FileDown size={18} />
                        </button>
                        
                        {/* PDF disabled for now
                        <button 
                          className="btn btn-outline btn-sm" 
                          onClick={() => handleDownloadPDFSingle(fileObj)}
                          title="Download PDF"
                        >
                          <FileText size={18} />
                        </button>
                        */}
                        
                        {/* Print disabled for now
                        <button 
                          className="btn btn-primary btn-sm" 
                          onClick={() => handlePrintSingle(fileObj)}
                          title="Print Langsung"
                        >
                          <Printer size={18} />
                        </button>
                        */}
                      </div>
                    </div>
                  ))}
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
    </div>
  );
}

export default App;
