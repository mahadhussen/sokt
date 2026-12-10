// Auto-genererad från JobTech Taxonomy (type=region), 2026-12-10.
// 21 svenska län (NUTS3). Regenerera vid behov; ändra inte för hand.

export interface Region {
  id: string
  name: string
  // Länskod (SCB, tvåsiffrig). JobSearch tar concept-id, men ARKIVET
  // (historical.api) vill ha koden — precis som för kommunerna.
  code: string
}

export const REGIONS: Region[] = [
  { id: 'DQZd_uYs_oKb', name: 'Blekinge län', code: '10' },
  { id: 'oDpK_oZ2_WYt', name: 'Dalarnas län', code: '20' },
  { id: 'K8iD_VQv_2BA', name: 'Gotlands län', code: '09' },
  { id: 'zupA_8Nt_xcD', name: 'Gävleborgs län', code: '21' },
  { id: 'wjee_qH2_yb6', name: 'Hallands län', code: '13' },
  { id: '65Ms_7r1_RTG', name: 'Jämtlands län', code: '23' },
  { id: 'MtbE_xWT_eMi', name: 'Jönköpings län', code: '06' },
  { id: '9QUH_2bb_6Np', name: 'Kalmar län', code: '08' },
  { id: 'tF3y_MF9_h5G', name: 'Kronobergs län', code: '07' },
  { id: '9hXe_F4g_eTG', name: 'Norrbottens län', code: '25' },
  { id: 'CaRE_1nn_cSU', name: 'Skåne län', code: '12' },
  { id: 'CifL_Rzy_Mku', name: 'Stockholms län', code: '01' },
  { id: 's93u_BEb_sx2', name: 'Södermanlands län', code: '04' },
  { id: 'zBon_eET_fFU', name: 'Uppsala län', code: '03' },
  { id: 'EVVp_h6U_GSZ', name: 'Värmlands län', code: '17' },
  { id: 'g5Tt_CAV_zBd', name: 'Västerbottens län', code: '24' },
  { id: 'NvUF_SP1_1zo', name: 'Västernorrlands län', code: '22' },
  { id: 'G6DV_fKE_Viz', name: 'Västmanlands län', code: '19' },
  { id: 'zdoY_6u5_Krt', name: 'Västra Götalands län', code: '14' },
  { id: 'xTCk_nT5_Zjm', name: 'Örebro län', code: '18' },
  { id: 'oLT3_Q9p_3nn', name: 'Östergötlands län', code: '05' },
]
