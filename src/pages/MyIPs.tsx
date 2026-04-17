import { Button, Card, Icon } from "@stellar/design-system"
import React, { useCallback, useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useWallet } from "../hooks/useWallet"
import type { IpRecord } from "../types/ip"
import { IP_TYPE_LABELS } from "../types/ip"
import { getOwnerIps, getIp } from "../contracts/ip_registry"
import { formatTimestamp, shortenAddress } from "../util/ipUtil"
import styles from "./MyIPs.module.css"

const MyIPs: React.FC = () => {
	const { address } = useWallet()
	const navigate = useNavigate()

	const [records, setRecords] = useState<IpRecord[]>([])
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const load = useCallback(async () => {
		if (!address) return
		setLoading(true)
		setError(null)
		try {
			const ids = await getOwnerIps(address)
			const fetched = await Promise.all(ids.map((id) => getIp(address, id)))
			setRecords(fetched.filter((r): r is IpRecord => r !== null))
		} catch (err: unknown) {
			setError(err instanceof Error ? err.message : String(err))
		} finally {
			setLoading(false)
		}
	}, [address])

	useEffect(() => {
		void load()
	}, [load])

	if (!address) {
		return (
			<div className={styles.MyIPs}>
				<h1>IP&apos;lerim</h1>
				<Card>
					<div className={styles.empty}>
						<Icon.Lock01 size="xl" />
						<p>IP&apos;lerinizi görmek için lütfen cüzdanınızı bağlayın.</p>
					</div>
				</Card>
			</div>
		)
	}

	return (
		<div className={styles.MyIPs}>
			<div className={styles.topBar}>
				<div>
					<h1 style={{ margin: 0 }}>IP&apos;lerim</h1>
					<p className={styles.subtitle} style={{ margin: "0.25rem 0 0" }}>
						{shortenAddress(address)} tarafından kayıtlı eserler
					</p>
				</div>
				<Link to="/register">
					<Button variant="primary" size="md">
						<Icon.PlusCircle size="sm" />
						Yeni Kayıt
					</Button>
				</Link>
			</div>

			{loading && (
				<Card>
					<p style={{ textAlign: "center" }}>
						<Icon.RefreshCw01 size="md" /> Yükleniyor…
					</p>
				</Card>
			)}

			{error && (
				<Card>
					<p style={{ color: "var(--sds-clr-red-10)" }}>Hata: {error}</p>
				</Card>
			)}

			{!loading && records.length === 0 && !error && (
				<Card>
					<div className={styles.empty}>
						<Icon.File06 size="xl" />
						<p>Henüz kayıtlı bir fikri mülkiyetiniz yok.</p>
						<Link to="/register">
							<Button variant="primary" size="md">
								İlk IP&apos;nizi Kaydedin
							</Button>
						</Link>
					</div>
				</Card>
			)}

			<div className={styles.grid}>
				{records.map((record) => (
					<div
						key={record.id}
						className={styles.ipCard}
						onClick={() => navigate(`/ip/${record.id}`)}
					>
					<Card>
						<h3>{record.title}</h3>
						<div className={styles.meta}>
							{formatTimestamp(record.registered_at)} &mdash;{" "}
							<span className={styles.badge}>{IP_TYPE_LABELS[record.ip_type]}</span>
							{record.is_licensed && (
								<span className={`${styles.badge} ${styles.badgeLicensed}`}>
									Lisanslı
								</span>
							)}
						</div>
						{record.description && (
							<p style={{ fontSize: "0.85rem", margin: "0.4rem 0 0.6rem" }}>
								{record.description.slice(0, 100)}
								{record.description.length > 100 ? "…" : ""}
							</p>
						)}
						<div className={styles.hash}>{record.file_hash}</div>
					</Card>
					</div>
				))}
			</div>
		</div>
	)
}

export default MyIPs
