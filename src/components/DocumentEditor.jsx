import React, { useState } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';

const DocumentEditor = ({ initialData, onSave, isBatchMode = false }) => {
  const taParts = (initialData.ta || '').split('/');
  
  const [formData, setFormData] = useState({
    semester: initialData.semester || '',
    ta_left: taParts[0]?.trim() || '',
    ta_right: taParts[1]?.trim() || '',
    kelas: initialData.kelas || '',
    guru: initialData.guru || '',
    kota: initialData.kota || 'Bekasi',
    tanggal_ttd: initialData.tanggal_ttd || new Date().getFullYear().toString(),
    kepala_sekolah: {
      nama: initialData.kepala_sekolah?.nama || 'DEDE ROHIDAH, M.Pd',
      nip: initialData.kepala_sekolah?.nip || '19610831198305201'
    },
    guru_mapel: {
      nama: initialData.guru_mapel?.nama || 'ALFIYAH, S.Pd.I',
      nip: initialData.guru_mapel?.nip || '197211162025212004'
    }
  });

  const [students, setStudents] = useState([...(initialData.nama || [])]);

  const handleChange = (e, section = null) => {
    const { name, value } = e.target;
    if (section) {
      setFormData(prev => ({
        ...prev,
        [section]: {
          ...prev[section],
          [name]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleStudentChange = (index, value) => {
    const newStudents = [...students];
    newStudents[index] = value;
    setStudents(newStudents);
  };

  const addStudent = () => {
    setStudents([...students, '']);
  };

  const removeStudent = (index) => {
    const newStudents = [...students];
    newStudents.splice(index, 1);
    setStudents(newStudents);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalData = {
      ...initialData, // keep any other fields intact
      ...formData,
      ta: `${formData.ta_left}/${formData.ta_right}`,
      kota: formData.kota?.trim() || 'Bekasi',
      tanggal_ttd: formData.tanggal_ttd?.trim() || new Date().getFullYear().toString(),
      kepala_sekolah: {
        nama: formData.kepala_sekolah.nama?.trim() || 'DEDE ROHIDAH, M.Pd',
        nip: formData.kepala_sekolah.nip?.trim() || '19610831198305201'
      },
      guru_mapel: {
        nama: formData.guru_mapel.nama?.trim() || 'ALFIYAH, S.Pd.I',
        nip: formData.guru_mapel.nip?.trim() || '197211162025212004'
      },
      nama: isBatchMode ? initialData.nama : students.filter(s => s.trim() !== '') // remove empty names if not batch mode
    };
    
    // In batch mode, we probably don't want to overwrite kelas and guru if they were changed here accidentally,
    // but the inputs are hidden so they shouldn't change.
    
    onSave(finalData);
  };

  return (
    <div className="document-editor">
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          {/* Main Info */}
          <div className="form-section">
            <h4 className="section-title">Informasi Utama</h4>
            <div className="form-group">
              <label>Semester</label>
              <select name="semester" value={formData.semester} onChange={handleChange} required className="input-field">
                <option value="1">Semester 1 (Juli - Desember)</option>
                <option value="2">Semester 2 (Januari - Juni)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Tahun Ajaran</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="text" name="ta_left" value={formData.ta_left} onChange={handleChange} required className="input-field" placeholder="YYYY" />
                <span style={{ fontSize: '1.2rem', color: 'var(--color-text-muted)', fontWeight: 'bold' }}>/</span>
                <input type="text" name="ta_right" value={formData.ta_right} onChange={handleChange} required className="input-field" placeholder="YYYY" />
              </div>
            </div>
            {!isBatchMode && (
              <>
                <div className="form-group">
                  <label>Kelas</label>
                  <input type="text" name="kelas" value={formData.kelas} onChange={handleChange} required className="input-field" />
                </div>
                <div className="form-group">
                  <label>Guru Wali / Pengajar</label>
                  <input type="text" name="guru" value={formData.guru} onChange={handleChange} className="input-field" placeholder="Contoh: NURLAELA FITRI, S.Pd" />
                </div>
              </>
            )}
          </div>

          {/* Additional Info */}
          <div className="form-section">
            <h4 className="section-title">Informasi Tanda Tangan (Opsional)</h4>
            <div className="form-group">
              <label>Kota (Kop)</label>
              <input type="text" name="kota" value={formData.kota} onChange={handleChange} className="input-field" placeholder="Default: Bekasi" />
            </div>
            <div className="form-group">
              <label>Tahun / Tanggal TTD</label>
              <input type="text" name="tanggal_ttd" value={formData.tanggal_ttd} onChange={handleChange} className="input-field" placeholder="Default: 2025" />
            </div>
            <div className="form-group">
              <label>Nama Kepala Sekolah</label>
              <input type="text" name="nama" value={formData.kepala_sekolah.nama} onChange={(e) => handleChange(e, 'kepala_sekolah')} className="input-field" />
            </div>
            <div className="form-group">
              <label>NIP Kepala Sekolah</label>
              <input type="text" name="nip" value={formData.kepala_sekolah.nip} onChange={(e) => handleChange(e, 'kepala_sekolah')} className="input-field" />
            </div>
            <div className="form-group">
              <label>Nama Guru Mapel (Kanan)</label>
              <input type="text" name="nama" value={formData.guru_mapel.nama} onChange={(e) => handleChange(e, 'guru_mapel')} className="input-field" />
            </div>
            <div className="form-group">
              <label>NIP Guru Mapel</label>
              <input type="text" name="nip" value={formData.guru_mapel.nip} onChange={(e) => handleChange(e, 'guru_mapel')} className="input-field" />
            </div>
          </div>
        </div>

        {/* Student List - Hidden in Batch Mode */}
        {!isBatchMode && (
          <div className="form-section mt-4">
            <div className="flex-between">
              <h4 className="section-title">Daftar Siswa ({students.length})</h4>
              <button type="button" className="btn btn-outline btn-sm" onClick={addStudent}>
                <Plus size={16} /> Tambah Siswa
              </button>
            </div>
            
            <div className="students-list">
              {students.map((student, index) => (
                <div key={index} className="student-row">
                  <span className="student-number">{index + 1}.</span>
                  <input 
                    type="text" 
                    value={student} 
                    onChange={(e) => handleStudentChange(index, e.target.value)} 
                    className="input-field flex-grow" 
                    placeholder="Nama Siswa"
                    required
                  />
                  <button 
                    type="button" 
                    className="btn btn-danger btn-sm icon-only" 
                    onClick={() => removeStudent(index)}
                    title="Hapus Siswa"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {students.length === 0 && <p className="text-muted text-center py-4">Belum ada siswa.</p>}
            </div>
          </div>
        )}

        <div className="form-actions mt-6">
          <button type="submit" className="btn btn-primary w-full">
            <Save size={20} /> Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  );
};

export default DocumentEditor;
