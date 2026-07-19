import React from 'react';

const DocumentPreview = ({ data, mode = 'absensi' }) => {
  if (!data) return null;

  const isSemester2 = String(data.semester).trim() === "2";
  const months = isSemester2 
    ? ["JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI"]
    : ["JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER"];

  const students = data.nama || [];
  
  const kota = data.kota || "Bekasi";
  const tanggalTtd = data.tanggal_ttd || new Date().getFullYear().toString();
  const kepsek = Object.assign(
    { nama: "DEDE ROHIDAH, M.Pd", nip: "19610831198305201", jabatan: "Kepala Sekolah SDN Tridaya Sakti 03" },
    data.kepala_sekolah || {}
  );
  const guru = Object.assign(
    { nama: "ALFIYAH, S.Pd.I", nip: "197211162025212004", jabatan: "Guru Mapel PAI" },
    data.guru_mapel || {}
  );

  return (
    <div className="preview-container">
      <div className="preview-page">
        {mode === 'absensi' ? (
          <>
            <div className="preview-header">
              <h2>ABSENSI SISWA SEMESTER {data.semester}</h2>
              <h2>TA. {data.ta}</h2>
              <h3 className="preview-kelas">KELAS {data.kelas}{data.guru ? ` : ${data.guru}` : ""}</h3>
            </div>
            
            <div className="table-responsive">
              <table className="absensi-table">
                <thead>
                  <tr>
                    <th rowSpan={2} style={{ width: '40px' }}>NO</th>
                    <th rowSpan={2} style={{ minWidth: '150px' }}>NAMA</th>
                    {months.map((m, idx) => (
                      <th colSpan={5} key={idx}>{m}</th>
                    ))}
                  </tr>
                  <tr>
                    {months.map((_, mIdx) => (
                      <React.Fragment key={`days-${mIdx}`}>
                        {[1, 2, 3, 4, 5].map(d => (
                          <th key={d} style={{ width: '20px' }}>{d}</th>
                        ))}
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, sIdx) => (
                    <tr key={sIdx}>
                      <td className="text-center">{sIdx + 1}</td>
                      <td className="text-left">{student}</td>
                      {Array.from({ length: 30 }).map((_, i) => (
                        <td key={i}></td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <div className="preview-header" style={{ fontFamily: 'Times New Roman, serif', marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>DAFTAR NILAI</h2>
              <h2 style={{ margin: 0 }}>SDN TRIDAYASAKTI 03</h2>
              <h2 style={{ margin: 0 }}>TAHUN PELAJARAN {data.ta}</h2>
              <h3 className="preview-kelas" style={{ textAlign: 'left', textDecoration: 'underline', marginBottom: '0.5rem', marginTop: '20px' }}>
                KELAS {data.kelas}{data.guru ? ` : ${data.guru}` : ""}
              </h3>
            </div>
            
            <div className="table-responsive">
              <table className="absensi-table nilai-table" style={{ fontFamily: 'Arial, sans-serif' }}>
                <thead style={{ backgroundColor: '#F2F2F2' }}>
                  <tr>
                    <th rowSpan={2} style={{ width: '4%' }}>NO</th>
                    <th rowSpan={2} style={{ width: '30%', textAlign: 'center' }}>NAMA SISWA</th>
                    <th colSpan={5}>FORMATIF</th>
                    <th rowSpan={2} style={{ width: '12%' }}>JUMLAH NILAI</th>
                    <th colSpan={2}>SUMATIF</th>
                  </tr>
                  <tr>
                    {[1, 2, 3, 4, 5].map(d => (
                      <th key={`f-${d}`} style={{ width: '7%' }}>{d}</th>
                    ))}
                    <th style={{ width: '9%' }}>STS</th>
                    <th style={{ width: '9%' }}>SAS</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, sIdx) => (
                    <tr key={sIdx}>
                      <td className="text-center">{sIdx + 1}</td>
                      <td className="text-left">{student}</td>
                      {[1, 2, 3, 4, 5].map((_, i) => <td key={`fc-${i}`}></td>)}
                      <td></td>
                      <td></td>
                      <td></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="preview-signatures">
          <div className="sig-block">
            <p>Mengetahui</p>
            <p>{kepsek.jabatan}</p>
            <br /><br /><br />
            <p className="sig-name"><u>{kepsek.nama}</u></p>
            <p>NIP. {kepsek.nip}</p>
          </div>
          <div className="sig-block text-right">
            <p>{kota}, {tanggalTtd}</p>
            <p>{guru.jabatan}</p>
            <br /><br /><br />
            <p className="sig-name"><u>{guru.nama}</u></p>
            <p>NIP. {guru.nip}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentPreview;
