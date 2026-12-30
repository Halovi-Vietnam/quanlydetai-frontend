/**
 * Biểu đồ cột ISI/Scopus; cột xám bên trái là tổng cùng tháng năm trước.
 */
import type { ExecutiveTrendPoint } from '@/services/api/home';
import { useEffect, useRef, useState } from 'react';
import styles from './HomeForLanhDao.less';

export const MAU_ISI = '#1268c4';
export const MAU_SCOPUS = '#f2a600';
export const MAU_NAM_TRUOC = '#b4bcc7';

const TRAI = 34;
const DAY = 24;
const TREN = 24;

export type CotBieuDo = ExecutiveTrendPoint & {
  chuaCapNhat?: boolean;
  chuaToi?: boolean;
};

const tenKy = (t: CotBieuDo) => t.period.replace(/^T/, 'Tháng ');
const docCot = (t: CotBieuDo) => {
  const nay = t.chuaCapNhat
    ? 'chưa cập nhật'
    : `${t.isi} ISI, ${t.scopus} Scopus`;
  return `${tenKy(t)}: ${nay}${
    t.previous === null ? '' : `, năm trước ${t.previous}`
  }`;
};

const IsiScopusChart: React.FC<{ data: CotBieuDo[]; year: number | null }> = ({
  data,
  year,
}) => {
  const khung = useRef<HTMLDivElement>(null);
  const [{ rong, cao }, setCo] = useState({ rong: 640, cao: 230 });
  const [chon, setChon] = useState<number | null>(null);

  useEffect(() => {
    const el = khung.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() =>
      setCo({
        rong: Math.max(260, el.clientWidth),
        cao: Math.max(174, el.clientHeight),
      }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const dinh = Math.max(
    4,
    ...data.map((t) => Math.max(t.isi + t.scopus, t.previous ?? 0)),
  );
  const buoc =
    [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((b) => dinh / b <= 5) ?? 1000;
  const max = Math.ceil(dinh / buoc) * buoc;
  const y = (v: number) => TREN + (cao - TREN - DAY) * (1 - v / max);
  const o = (rong - TRAI) / data.length;
  const cot = year ? Math.min(32, o * 0.36) : Math.min(34, o * 0.58);

  const phim = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const d = e.key === 'ArrowRight' ? 1 : -1;
    const batDau = d > 0 ? -1 : data.length;
    setChon((c) => Math.min(data.length - 1, Math.max(0, (c ?? batDau) + d)));
  };

  // Gộp các cột trống liền nhau thành một dải nền
  const dai: Array<{ tu: number; den: number }> = [];
  data.forEach((t, i) => {
    if (!t.chuaCapNhat) return;
    const cuoi = dai[dai.length - 1];
    if (cuoi && cuoi.den === i - 1) cuoi.den = i;
    else dai.push({ tu: i, den: i });
  });

  const hien = chon === null ? undefined : data[chon];
  const giuaChon = TRAI + o * ((chon ?? 0) + 0.5);
  const dong = (mau: string | null, ten: string, v: number) => (
    <div>
      <i style={{ background: mau ?? 'transparent' }} />
      <span>{ten}</span>
      <b>{v}</b>
    </div>
  );

  return (
    <div
      ref={khung}
      className={styles.chart}
      tabIndex={0}
      role="group"
      aria-label={`Biểu đồ bài ISI/Scopus, dùng phím mũi tên để đọc từng cột. ${data
        .map(docCot)
        .join('; ')}`}
      onKeyDown={phim}
      onBlur={() => setChon(null)}
      onPointerLeave={() => setChon(null)}
    >
      <svg
        viewBox={`0 0 ${rong} ${cao}`}
        width="100%"
        height={cao}
        aria-hidden="true"
      >
        <defs>
          <pattern
            id="chua-cap-nhat"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="8" height="8" fill="#fafbfc" />
            <line y2="8" stroke="#e3e8ee" strokeWidth="3" />
          </pattern>
        </defs>
        {dai.map(({ tu, den }) => {
          const w = o * (den - tu + 1);
          return (
            <g key={tu}>
              <rect
                x={TRAI + o * tu}
                y={0}
                width={w}
                height={cao - DAY}
                fill="url(#chua-cap-nhat)"
              />
              {w > 96 && (
                <text x={TRAI + o * tu + w / 2} y={15} textAnchor="middle">
                  Chưa cập nhật
                </text>
              )}
            </g>
          );
        })}
        {Array.from({ length: max / buoc + 1 }, (_, i) => i * buoc).map((v) => (
          <g key={v}>
            <line x1={TRAI} x2={rong} y1={y(v)} y2={y(v)} stroke="#e6eaf0" />
            <text x={TRAI - 8} y={y(v) + 4} textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {data.map((t, i) => {
          const giua = TRAI + o * (i + 0.5);
          const x = year ? giua + 1 : giua - cot / 2;
          const tong = t.isi + t.scopus;
          return (
            <g key={t.period} onPointerEnter={() => setChon(i)}>
              <rect
                x={giua - o / 2}
                y={TREN}
                width={o}
                height={cao - TREN - DAY}
                fill={chon === i ? '#0000000a' : 'transparent'}
              />
              {!!t.previous && (
                <rect
                  x={giua - 1 - cot}
                  y={y(t.previous)}
                  width={cot}
                  height={y(0) - y(t.previous)}
                  fill={MAU_NAM_TRUOC}
                />
              )}
              {t.isi > 0 && (
                <rect
                  x={x}
                  y={y(t.isi)}
                  width={cot}
                  height={y(0) - y(t.isi)}
                  fill={MAU_ISI}
                />
              )}
              {t.scopus > 0 && (
                <rect
                  x={x}
                  y={y(tong)}
                  width={cot}
                  height={Math.max(1, y(t.isi) - y(tong) - (t.isi ? 2 : 0))}
                  fill={MAU_SCOPUS}
                />
              )}
              {/* Cột hẹp thì chỉ ghi số năm nay để hai số không đè nhau */}
              {!!t.previous && o >= 52 && (
                <text
                  x={giua - 1 - cot / 2}
                  y={y(t.previous) - 5}
                  textAnchor="middle"
                >
                  {t.previous}
                </text>
              )}
              {!t.chuaCapNhat && !t.chuaToi && (
                <text
                  className={styles.tongCot}
                  x={x + cot / 2}
                  y={y(tong) - 5}
                  textAnchor="middle"
                >
                  {tong}
                </text>
              )}
              <text x={giua} y={cao - 5} textAnchor="middle">
                {t.period}
              </text>
            </g>
          );
        })}
      </svg>
      {hien && (
        <div
          className={styles.tip}
          // Nửa phải biểu đồ thì mở khung sang trái để không tràn ra ngoài
          style={
            giuaChon > rong / 2
              ? { right: rong - giuaChon + o / 2 + 4 }
              : { left: giuaChon + o / 2 + 4 }
          }
        >
          <strong>{tenKy(hien)}</strong>
          {hien.chuaCapNhat ? (
            <div>Chưa cập nhật dữ liệu</div>
          ) : (
            <>
              {dong(MAU_ISI, 'ISI', hien.isi)}
              {dong(MAU_SCOPUS, 'Scopus', hien.scopus)}
              {dong(null, 'Tổng', hien.isi + hien.scopus)}
            </>
          )}
          {hien.previous !== null &&
            year &&
            dong(MAU_NAM_TRUOC, `Cùng tháng ${year - 1}`, hien.previous)}
        </div>
      )}
      <span className={styles.docManHinh} aria-live="polite">
        {hien && docCot(hien)}
      </span>
    </div>
  );
};

export default IsiScopusChart;
