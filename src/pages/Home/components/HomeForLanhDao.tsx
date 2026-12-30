/**
 * Dashboard điều hành (Lãnh đạo / Super Admin).
 * Số liệu lấy từ /api/home/executive và tự làm mới mỗi 30 giây.
 */
import {
  exportExecutiveDashboard,
  fetchExecutiveDashboard,
  type ExecutiveDashboardData,
  type ExecutiveRankBy,
  type ExecutiveUnitRow,
} from '@/services/api/home';
import { downloadBlob } from '@/utils/download';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  ClockCircleOutlined,
  ExclamationCircleFilled,
  FileExcelOutlined,
  FilePdfOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { Link, useAccess } from '@umijs/max';
import {
  Alert,
  Button,
  Card,
  Empty,
  Modal,
  Segmented,
  Select,
  Skeleton,
  Table,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './HomeForLanhDao.less';
import IsiScopusChart, {
  MAU_ISI,
  MAU_NAM_TRUOC,
  MAU_SCOPUS,
  type CotBieuDo,
} from './IsiScopusChart';
import ReportScheduleModal from './ReportScheduleModal';

const CHU_KY_LAM_MOI = 30_000;
const SO_DON_VI = 8;
const MAU_DA_CHI = '#0f766e';
// Mỗi loại số liệu một màu, dùng chung cho ô chỉ số và thanh xếp hạng
const MAU_CHI_SO = {
  isiScopus: MAU_ISI,
  publications: '#5b4bb7',
  projects: '#a23b72',
};

const so = (v: number) => v.toLocaleString('vi-VN');
const phanTram = (v: number | null) =>
  v === null
    ? '–'
    : `${v.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
const trieu = (v: number) =>
  (v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 });

const ChenhLech: React.FC<{ value: number }> = ({ value }) =>
  value === 0 ? (
    <span className={styles.zero}>0</span>
  ) : (
    <span
      className={value < 0 ? styles.down : styles.up}
      aria-label={`${value < 0 ? 'Giảm' : 'Tăng'} ${so(Math.abs(value))}`}
    >
      {value < 0 ? '↓' : '↑'} {so(Math.abs(value))}
    </span>
  );

/** Số 0 in nhạt để mắt đọc ngay được các ô có số liệu */
const SoBang: React.FC<{ value: number }> = ({ value }) => (
  <span className={value ? undefined : styles.zero}>{so(value)}</span>
);

const iconSapXep = ({
  sortOrder,
}: {
  sortOrder?: 'ascend' | 'descend' | null;
}) => {
  if (sortOrder === 'descend')
    return <ArrowDownOutlined style={{ marginLeft: 4, color: '#1890ff' }} />;
  if (sortOrder === 'ascend')
    return <ArrowUpOutlined style={{ marginLeft: 4, color: '#1890ff' }} />;
  return (
    <SwapOutlined
      rotate={90}
      style={{ marginLeft: 4, color: 'rgba(0, 0, 0, 0.35)' }}
    />
  );
};

const ChuGiai: React.FC<{ muc: Array<[mau: string, ten: string]> }> = ({
  muc,
}) => (
  <span className={styles.mau}>
    {muc.map(([mau, ten]) => (
      <span key={ten}>
        <i style={{ background: mau }} />
        {ten}
      </span>
    ))}
  </span>
);

/** Đánh dấu tháng chưa cập nhật và tháng chưa tới để không hiểu nhầm là bằng 0 */
const cotBieuDo = (d: ExecutiveDashboardData): CotBieuDo[] => {
  if (!d.year) return d.trend;
  const lucTinh = dayjs(d.generatedAt);
  const thangCuoi = d.year === lucTinh.year() ? lucTinh.month() + 1 : 12;
  return d.trend.map((t, i) => ({
    ...t,
    chuaCapNhat: d.emptyMonths.includes(i + 1),
    chuaToi: i + 1 > thangCuoi,
  }));
};

/** [8, 9, 10, 12] thành "8–10, 12" */
const gonThang = (thang: number[]) =>
  thang
    .filter((m) => !thang.includes(m - 1))
    .map((dau) => {
      let cuoi = dau;
      while (thang.includes(cuoi + 1)) cuoi += 1;
      return cuoi === dau ? `${dau}` : `${dau}–${cuoi}`;
    })
    .join(', ');

const TEN_COT_XEP_HANG = {
  isiScopus: 'Số bài',
  publications: 'Kết quả',
  projects: 'Đề tài',
};

type DongBang = ExecutiveUnitRow & { rank: number };
const lechIsi = (r: ExecutiveUnitRow) => r.isiScopus - r.isiScopusPrev;

const HomeForLanhDao: React.FC = () => {
  const access = useAccess();
  const [year, setYear] = useState(new Date().getFullYear()); // 0 = tất cả các năm
  const [departmentId, setDepartmentId] = useState(0); // 0 = toàn trường
  const [rankBy, setRankBy] = useState<ExecutiveRankBy>('isiScopus');
  const [data, setData] = useState<ExecutiveDashboardData>();
  const [matKetNoi, setMatKetNoi] = useState(false);
  const [dangXuat, setDangXuat] = useState<'excel' | 'pdf'>();
  const [moBang, setMoBang] = useState(false);
  const [moKhoanChi, setMoKhoanChi] = useState(false);
  const [moThieu, setMoThieu] = useState(false);
  const [moLich, setMoLich] = useState(false);
  const lanGoi = useRef(0);

  const loadData = useCallback(async () => {
    lanGoi.current += 1;
    const lan = lanGoi.current;
    try {
      const res = await fetchExecutiveDashboard({
        year: year || undefined,
        departmentId: departmentId || undefined,
        rankBy,
      });
      // Bỏ kết quả về muộn của bộ lọc cũ
      if (lan !== lanGoi.current) return;
      setData(res.data);
      setMatKetNoi(false);
    } catch {
      if (lan === lanGoi.current) setMatKetNoi(true);
    }
  }, [year, departmentId, rankBy]);

  useEffect(() => {
    void loadData();
    const timer = setInterval(() => {
      if (!document.hidden) void loadData();
    }, CHU_KY_LAM_MOI);
    return () => {
      clearInterval(timer);
      lanGoi.current += 1;
    };
  }, [loadData]);

  const xuat = async (format: 'excel' | 'pdf') => {
    setDangXuat(format);
    try {
      const blob = await exportExecutiveDashboard(format, {
        year: year || undefined,
        departmentId: departmentId || undefined,
        rankBy,
      });
      const duoi = format === 'excel' ? 'xlsx' : 'pdf';
      downloadBlob(
        blob,
        `bao-cao-nckh_${dayjs().format('YYYYMMDD_HHmm')}.${duoi}`,
      );
    } catch (e: any) {
      message.error(e?.message || 'Xuất báo cáo thất bại');
    } finally {
      setDangXuat(undefined);
    }
  };

  const viecCho = (p: ExecutiveDashboardData['pending']) =>
    [
      {
        label: 'đề xuất chờ duyệt',
        value: p.proposals,
        to: '/projects/xet-duyet-dang-ky',
        duocXem: access.canReviewRegistration,
      },
      {
        label: 'ý tưởng chờ sơ loại',
        value: p.ideas,
        to: '/ideas/review',
        duocXem: access.canOpenIdeaReview,
      },
      {
        label: 'hồ sơ khoa học chờ xác minh',
        value: p.profiles,
        to: '/profile/list',
        duocXem: access.canViewProfileAll,
      },
      {
        label: 'kết quả NCKH chờ duyệt',
        value: p.publications,
        to: '/research-outputs',
        duocXem: access.canViewResearchOutputs,
      },
    ].filter((v) => v.value > 0 && v.duocXem);

  /** Mỗi chỉ số gồm số chính (so), số đối chiếu (phu) và lời giải thích cho số đối chiếu (y) */
  const chiSo = (d: ExecutiveDashboardData) => {
    const s = d.summary;
    const tyLe = (tu: number, mau: number) =>
      phanTram(mau ? (tu / mau) * 100 : 0);
    const congCacNam = { phu: 'Tất cả', y: 'các năm cộng lại' };
    const soVoiNamTruoc = () => {
      const truoc = s.publicationsPrev;
      if (truoc === null || !d.year) return congCacNam;
      const lech = s.publications - truoc;
      const y = `so với cùng kỳ ${d.year - 1}`;
      if (lech === 0) return { phu: 'Không đổi', y };
      if (truoc === 0) return { phu: '0', y: `cùng kỳ ${d.year - 1}` };
      return {
        phu: (
          <span className={lech < 0 ? styles.down : styles.up}>
            {lech < 0 ? 'Giảm' : 'Tăng'} {tyLe(Math.abs(lech), truoc)}
          </span>
        ),
        y,
      };
    };
    const deTai = () => {
      // Đề tài các năm trước gắn đơn vị chưa đủ nên không so theo năm khi lọc một đơn vị
      if (d.departmentId) {
        return {
          phu: tyLe(s.projects, d.total.projects),
          y: 'đề tài toàn trường',
        };
      }
      if (s.projectsPrev === null || !d.year) return congCacNam;
      return { phu: so(s.projectsPrev), y: `cả năm ${d.year - 1}` };
    };
    return [
      {
        ten: 'Kết quả NCKH',
        so: s.publications,
        mau: MAU_CHI_SO.publications,
        ...soVoiNamTruoc(),
      },
      {
        ten: 'Bài báo ISI/Scopus',
        so: d.isiScopus,
        mau: MAU_CHI_SO.isiScopus,
        phu: `${so(s.topQuartile)} bài`,
        y: 'thuộc Q1, Q2',
      },
      {
        ten: 'Người có kết quả NCKH',
        so: d.people.authors,
        mau: undefined,
        phu: tyLe(d.people.authors, d.people.profiles),
        y: `trên ${so(d.people.profiles)} hồ sơ`,
      },
      {
        ten: 'Đề tài nghiên cứu',
        so: s.projects,
        mau: MAU_CHI_SO.projects,
        ...deTai(),
      },
    ];
  };

  const veSoSanh = (d: ExecutiveDashboardData) => {
    if (d.isiScopusPrev === null || !d.year) return null;
    const lech = d.isiScopus - d.isiScopusPrev;
    if (lech === 0) return `Bằng cùng kỳ ${d.year - 1}`;
    return (
      <>
        <span className={lech < 0 ? styles.down : styles.up}>
          {lech < 0 ? 'Ít hơn' : 'Nhiều hơn'} {so(Math.abs(lech))} bài
        </span>{' '}
        so với cùng kỳ {d.year - 1}
      </>
    );
  };

  const veKhoanChi = (lines: ExecutiveDashboardData['budgetLines']) => {
    const lon = (l: (typeof lines)[number]) => Math.max(l.planned, l.disbursed);
    const max = Math.max(1, ...lines.map(lon));
    const chuaChi = lines.filter((l) => !l.disbursed);
    const dong = [...lines]
      .filter((l) => moKhoanChi || l.disbursed)
      .sort((a, b) => b.disbursed - a.disbursed || b.planned - a.planned)
      .map((l) => (
        <div key={l.code} className={l.disbursed ? undefined : styles.chuaChi}>
          <span title={l.label}>{l.label}</span>
          <span>
            {/* Độ dài thanh theo độ lớn dự toán, để so được giữa các khoản */}
            <span
              className={styles.bar}
              style={{ width: `${(lon(l) / max) * 100}%` }}
            >
              <i
                style={{
                  width: `${Math.min(100, l.rate ?? 100)}%`,
                  background: l.disbursed > l.planned ? '#b42318' : MAU_DA_CHI,
                }}
              />
            </span>
          </span>
          <b>{l.disbursed ? phanTram(l.rate) : 'Chưa chi'}</b>
          <span className={styles.money}>
            {trieu(l.disbursed)} / {trieu(l.planned)} triệu
          </span>
        </div>
      ));
    return (
      <>
        {dong}
        {chuaChi.length > 0 && (
          <button
            type="button"
            className={styles.gop}
            aria-expanded={moKhoanChi}
            onClick={() => setMoKhoanChi(!moKhoanChi)}
          >
            <span>
              {chuaChi.length} khoản chưa chi, dự toán{' '}
              {trieu(chuaChi.reduce((t, l) => t + l.planned, 0))} triệu
            </span>
            <span>{moKhoanChi ? 'Thu gọn' : 'Xem từng khoản'}</span>
          </button>
        )}
      </>
    );
  };

  const veXepHang = (d: ExecutiveDashboardData) => {
    const dau = d.ranking.slice(0, SO_DON_VI);
    const chon = d.ranking.find((r) => r.departmentId === d.departmentId);
    if (chon && !dau.includes(chon)) dau[SO_DON_VI - 1] = chon;
    const max = Math.max(1, d.ranking[0]?.[d.rankBy] ?? 0);
    const soSanh = d.year && d.rankBy !== 'projects';
    return (
      <>
        <div className={styles.dauCot}>
          <span>Hạng</span>
          <span>Đơn vị</span>
          <span>{TEN_COT_XEP_HANG[d.rankBy]}</span>
          <span>{soSanh ? `So với ${Number(d.year) - 1}` : ''}</span>
        </div>
        <ol className={styles.ranking}>
          {dau.map((r) => {
            const dangChon = r.departmentId === departmentId;
            return (
              <li key={r.departmentId}>
                <button
                  type="button"
                  aria-pressed={dangChon}
                  title={
                    d.rankBy === 'isiScopus'
                      ? `${r.isi} ISI, ${r.scopus} Scopus`
                      : undefined
                  }
                  onClick={() =>
                    setDepartmentId(dangChon ? 0 : r.departmentId ?? 0)
                  }
                >
                  <span className={styles.no}>{r.rank}</span>
                  <span>{r.unit}</span>
                  <b>{so(r[d.rankBy])}</b>
                  <span className={styles.lech}>
                    {d.year && d.rankBy === 'isiScopus' && (
                      <ChenhLech value={lechIsi(r)} />
                    )}
                    {d.year && d.rankBy === 'publications' && (
                      <ChenhLech value={r.publications - r.publicationsPrev} />
                    )}
                  </span>
                  <span className={styles.bar}>
                    {d.rankBy === 'isiScopus' ? (
                      <>
                        <i
                          style={{
                            width: `${(r.isi / max) * 100}%`,
                            background: MAU_ISI,
                          }}
                        />
                        <i
                          style={{
                            width: `${(r.scopus / max) * 100}%`,
                            background: MAU_SCOPUS,
                          }}
                        />
                      </>
                    ) : (
                      <i
                        style={{
                          width: `${(r[d.rankBy] / max) * 100}%`,
                          background: MAU_CHI_SO[d.rankBy],
                        }}
                      />
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </>
    );
  };

  const cotSo = (
    title: string,
    dataIndex:
      | 'isi'
      | 'scopus'
      | 'isiScopus'
      | 'isiScopusPrev'
      | 'publications'
      | 'projects',
    width: number,
  ) => ({
    title,
    dataIndex,
    width,
    align: 'right' as const,
    sorter: (a: DongBang, b: DongBang) => a[dataIndex] - b[dataIndex],
    sortDirections: ['descend' as const, 'ascend' as const],
    sortIcon: iconSapXep,
    render: (v: number) => <SoBang value={v} />,
  });
  const cotBang: ColumnsType<DongBang> = [
    { title: 'Hạng', dataIndex: 'rank', width: 60, align: 'center' },
    { title: 'Đơn vị', dataIndex: 'unit' },
    {
      title: 'Bài báo ISI/Scopus',
      children: [
        cotSo('ISI', 'isi', 66),
        cotSo('Scopus', 'scopus', 90),
        { ...cotSo('Tổng', 'isiScopus', 76), render: (v) => <b>{so(v)}</b> },
        ...(data?.year
          ? [
              cotSo(`Cùng kỳ ${data.year - 1}`, 'isiScopusPrev', 130),
              {
                title: 'Tăng/giảm',
                key: 'lech',
                width: 112,
                align: 'right' as const,
                sorter: (a: DongBang, b: DongBang) => lechIsi(a) - lechIsi(b),
                sortDirections: ['descend' as const, 'ascend' as const],
                sortIcon: iconSapXep,
                render: (_: unknown, r: DongBang) => (
                  <ChenhLech value={lechIsi(r)} />
                ),
              },
            ]
          : []),
      ],
    },
    cotSo('Kết quả NCKH', 'publications', 136),
    cotSo('Đề tài', 'projects', 80),
    {
      title: 'Giải ngân',
      dataIndex: 'disbursementRate',
      width: 88,
      align: 'right',
      render: phanTram,
    },
  ];
  const veDongCuoi = (r: ExecutiveUnitRow, className?: string) => (
    <Table.Summary.Row className={className}>
      <Table.Summary.Cell index={0} colSpan={2}>
        {r.unit}
      </Table.Summary.Cell>
      {[
        so(r.isi),
        so(r.scopus),
        so(r.isiScopus),
        ...(data?.year
          ? [so(r.isiScopusPrev), <ChenhLech key="lech" value={lechIsi(r)} />]
          : []),
        so(r.publications),
        so(r.projects),
        phanTram(r.disbursementRate),
      ].map((v, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <Table.Summary.Cell key={i} index={i + 2} align="right">
          {v}
        </Table.Summary.Cell>
      ))}
    </Table.Summary.Row>
  );

  // Bộ lọc đã đổi nhưng số liệu mới chưa về
  const namNay = data?.year ? ` ${data.year}` : '';
  const dangLoc =
    !matKetNoi &&
    !!data &&
    ((data.year ?? 0) !== year ||
      (data.departmentId ?? 0) !== departmentId ||
      data.rankBy !== rankBy);

  return (
    <PageContainer ghost header={{ title: '' }}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1>Tổng quan nghiên cứu khoa học</h1>
            <div
              className={matKetNoi ? styles.offline : styles.live}
              role="status"
            >
              {matKetNoi && 'Mất kết nối, số liệu có thể đã cũ'}
              {!matKetNoi &&
                (data
                  ? `Trực tuyến, cập nhật lúc ${dayjs(data.generatedAt).format(
                      'HH:mm:ss DD/MM/YYYY',
                    )}`
                  : 'Đang tải số liệu')}
            </div>
          </div>
          <div className={styles.nut}>
            <Button
              icon={<FileExcelOutlined />}
              loading={dangXuat === 'excel'}
              onClick={() => void xuat('excel')}
            >
              Xuất Excel
            </Button>
            <Button
              icon={<FilePdfOutlined />}
              loading={dangXuat === 'pdf'}
              onClick={() => void xuat('pdf')}
            >
              Xuất PDF
            </Button>
            <Button
              type="primary"
              icon={<ClockCircleOutlined />}
              onClick={() => setMoLich(true)}
            >
              Báo cáo tự động
            </Button>
          </div>
        </div>

        <section className={styles.tomTat} aria-label="Số liệu chính">
          <div className={styles.toolbar}>
            <Select
              aria-label="Năm"
              className={styles.year}
              value={year}
              onChange={setYear}
              options={[
                ...(data?.yearOptions ?? [year]).map((y) => ({
                  value: y,
                  label: `Năm ${y}`,
                })),
                { value: 0, label: 'Tất cả các năm' },
              ]}
            />
            <Select
              aria-label="Đơn vị"
              className={styles.dept}
              showSearch
              optionFilterProp="label"
              popupMatchSelectWidth={false}
              value={departmentId}
              onChange={setDepartmentId}
              options={[
                { value: 0, label: 'Toàn trường' },
                ...(data?.departments ?? []).map((d) => ({
                  value: d.id,
                  label: d.name,
                })),
              ]}
            />
            {data && viecCho(data.pending).length > 0 && (
              <div className={styles.viec}>
                <span>
                  <ExclamationCircleFilled /> Cần xử lý
                </span>
                {viecCho(data.pending).map((v) => (
                  <Link key={v.to} to={v.to}>
                    {so(v.value)} {v.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
          {data && (
            <dl className={styles.chiSo} aria-busy={dangLoc}>
              {chiSo(data).map((c) => (
                <div key={c.ten}>
                  <dt>{c.ten}</dt>
                  <dd>
                    <b style={{ color: c.mau }}>{so(c.so)}</b>
                    <span>
                      <strong>{c.phu}</strong>
                      {c.y}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {!data && (
          <Card>
            {matKetNoi ? (
              <Empty description="Không tải được số liệu dashboard">
                <Button onClick={() => void loadData()}>Tải lại</Button>
              </Empty>
            ) : (
              <Skeleton active paragraph={{ rows: 10 }} />
            )}
          </Card>
        )}
        {data && (
          <div className={styles.grid} aria-busy={dangLoc}>
            <section className={styles.pub}>
              <div className={styles.lead}>
                <h2>Bài báo ISI/Scopus</h2>
                <span>{veSoSanh(data)}</span>
              </div>
              <ChuGiai
                muc={[
                  [MAU_ISI, `ISI${namNay}`],
                  [MAU_SCOPUS, `Scopus${namNay}`],
                  ...(data.year
                    ? [
                        [
                          MAU_NAM_TRUOC,
                          `ISI + Scopus ${Number(data.year) - 1}`,
                        ] as [string, string],
                      ]
                    : []),
                ]}
              />
              <IsiScopusChart data={cotBieuDo(data)} year={data.year} />
              {data.emptyMonths.length > 0 && (
                <Alert
                  className={styles.thieu}
                  type="warning"
                  showIcon
                  message={`Tháng ${gonThang(
                    data.emptyMonths,
                  )} chưa cập nhật dữ liệu`}
                  action={
                    <Button
                      size="small"
                      type="link"
                      onClick={() => setMoThieu(true)}
                    >
                      Kiểm tra
                    </Button>
                  }
                />
              )}
            </section>

            <section className={styles.rank}>
              <div className={styles.lead}>
                <h2>Xếp hạng nghiên cứu theo đơn vị</h2>
                {data.rankBy === 'isiScopus' && (
                  <ChuGiai
                    muc={[
                      [MAU_ISI, 'ISI'],
                      [MAU_SCOPUS, 'Scopus'],
                    ]}
                  />
                )}
              </div>
              <Segmented
                block
                value={rankBy}
                onChange={(v) => setRankBy(v as ExecutiveRankBy)}
                options={[
                  { value: 'isiScopus', label: 'ISI/Scopus' },
                  { value: 'publications', label: 'Kết quả NCKH' },
                  { value: 'projects', label: 'Đề tài' },
                ]}
              />
              {data.ranking.length > 0 ? (
                veXepHang(data)
              ) : (
                <Empty description="Chưa có số liệu trong phạm vi này" />
              )}
              <Button block onClick={() => setMoBang(true)}>
                Xem bảng chi tiết {data.ranking.length} đơn vị
              </Button>
            </section>

            <section className={styles.bud}>
              <div className={styles.lead}>
                <h2>Tỷ lệ giải ngân</h2>
                {data.planned > 0 && (
                  <ChuGiai
                    muc={[
                      [MAU_DA_CHI, 'Đã chi'],
                      ['#d5dbe3', 'Dự toán'],
                    ]}
                  />
                )}
              </div>
              {data.planned === 0 ? (
                <p className={styles.muted}>
                  Chưa có đề tài nào mở kinh phí trong phạm vi này.
                </p>
              ) : (
                <div className={styles.fund}>
                  <div className={styles.tien}>
                    <b>{phanTram(data.disbursementRate)}</b>
                    <span>{so(data.fundedProjects)} nhiệm vụ có kinh phí</span>
                    <dl>
                      <dt>Đã chi</dt>
                      <dd>{trieu(data.disbursed)} triệu</dd>
                      <dt>Còn lại</dt>
                      <dd>{trieu(data.planned - data.disbursed)} triệu</dd>
                      <dt>Dự toán</dt>
                      <dd>{trieu(data.planned)} triệu</dd>
                    </dl>
                  </div>
                  <div className={styles.lines}>
                    {veKhoanChi(data.budgetLines)}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      <Modal
        title={`Bảng chi tiết theo đơn vị, ${
          data?.year ? `năm ${data.year}` : 'tất cả các năm'
        }`}
        open={moBang}
        onCancel={() => setMoBang(false)}
        footer={null}
        width={1220}
        centered
      >
        {data && (
          <Table<DongBang>
            className={styles.bang}
            rowKey="unit"
            size="small"
            bordered
            pagination={false}
            showSorterTooltip={false}
            scroll={{ x: 960, y: 'calc(100vh - 350px)' }}
            columns={cotBang}
            dataSource={data.ranking}
            summary={() => (
              <Table.Summary fixed>
                {veDongCuoi(data.unassigned)}
                {veDongCuoi(data.total, styles.tong)}
              </Table.Summary>
            )}
          />
        )}
        <p className={styles.ghiChu}>
          Bấm tên cột để sắp xếp. Cột Giải ngân có dấu – nghĩa là đơn vị chưa có
          đề tài mở kinh phí.
        </p>
      </Modal>
      {data && (
        <Modal
          title={`Tháng ${gonThang(data.emptyMonths)} năm ${
            data.year
          } chưa cập nhật`}
          open={moThieu}
          onCancel={() => setMoThieu(false)}
          footer={
            access.canViewResearchOutputs && (
              <Link to="/research-outputs/all">
                <Button type="primary">Mở danh sách kết quả NCKH</Button>
              </Link>
            )
          }
        >
          <p>
            Cả trường chưa có kết quả NCKH nào có ngày công bố trong các tháng
            này, nên hệ thống coi là chưa nhập, không phải bằng 0.
            {data.lastEntryAt &&
              ` Lần nhập gần nhất: ${dayjs(data.lastEntryAt).format(
                'DD/MM/YYYY',
              )}.`}
          </p>
          <Table
            size="small"
            rowKey="period"
            pagination={false}
            dataSource={data.emptyMonths
              .map((m) => data.trend[m - 1])
              .filter(Boolean)}
            columns={[
              {
                title: 'Tháng',
                dataIndex: 'period',
                render: (v: string) => v.replace('T', 'Tháng '),
              },
              {
                title: `Bài ISI/Scopus cùng tháng ${Number(data.year) - 1}`,
                dataIndex: 'previous',
                align: 'right',
              },
            ]}
          />
        </Modal>
      )}
      {moLich && <ReportScheduleModal onClose={() => setMoLich(false)} />}
    </PageContainer>
  );
};

export default HomeForLanhDao;
