import { Button, Card, Icon } from "@stellar/design-system"
import React, { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useWallet } from "../hooks/useWallet"
import type { IpRecord, LicenseType } from "../types/ip"
import {
	IP_TYPE_LABELS,
	LICENSE_TYPE_LABELS,
	LICENSE_TYPE_DESCRIPTIONS,
} from "../types/ip"
import { getIp, grantLicense, getLicense } from "../contracts/ip_registry"
import { formatTimestamp, shortenAddress } from "../util/ipUtil"
import styles from "./IPDetail.module.css"

const IPDetail: React.FC = () => {
	const { id } = useParams<{ id: string }>()
	const { address, signTransaction } = useWallet()
	const ipId = Number(id)

	const [record, setRecord] = useState<IpRecord | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	// License grant form
	const [licensee, setLicensee] = useState("")
	const [licenseType, setLicenseType] = useState<LicenseType>("ViewOnly")
	const [grantLoading, setGrantLoading] = useState(false)
	const [grantError, setGrantError] = useState<string | null>(null)
	const [grantSuccess, setGrantSuccess] = useState(false)

	// License check
	const [checkAddr, setCheckAddr] = useState("")
	const [checkedLicense, setCheckedLicense] = useState<string | null>(null)
	const [checkLoading, setCheckLoading] = useState(false)

	useEffect(() => {
		if (!address || !ipId) return
		setLoading(true)
		getIp(address, ipId)
			.then((r) => setRecord(r))
			.catch((e: unknown) =>
				setError(e instanceof Error ? e.message : String(e)),
			)
			.finally(() => setLoading(false))
	}, [address, ipId])

	const isOwner = address && record && record.owner === address

	const handleGrantLicense = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!address || !record) return
		setGrantLoading(true)
		setGrantError(null)
		setGrantSuccess(false)
		try {
			await grantLicense({
				ownerAddress: address,
				ip_id: ipId,
				licensee,
				license_type: licenseType,
				signTransaction,
			})
			setGrantSuccess(true)
			setLicensee("")
		} catch (err: unknown) {
			setGrantError(err instanceof Error ? err.message : String(err))
		} finally {
			setGrantLoading(false)
		}
	}

	const handleCheckLicense = async () => {
		if (!address || !checkAddr) return
		setCheckLoading(true)
		setCheckedLicense(null)
		try {
			const lic = await getLicense(address, ipId, checkAddr)
			if (lic) {
				setCheckedLicense(
					`${LICENSE_TYPE_LABELS[lic.license_type]} — ${formatTimestamp(lic.granted_at)} tarihinde verildi`,
				)
			} else {
				setCheckedLicense("Bu adres için lisans bulunamadı.")
			}
		} finally {
			setCheckLoading(false)
		}
	}

	if (!address) {
		return (
			<div className={styles.IPDetail}>
				<Card>
					<p style={{ textAlign: "center" }}>
						Detayları görmek için lütfen cüzdanınızı bağlayın.
					</p>
				</Card>
			</div>
		)
	}

	if (loading) {
		return (
			<div className={styles.IPDetail}>
				<Card>
					<p style={{ textAlign: "center" }}>
						<Icon.RefreshCw01 size="md" /> Yükleniyor…
					</p>
				</Card>
			</div>
		)
	}

	if (error || !record) {
		return (
			<div className={styles.IPDetail}>
				<Card>
					<p style={{ color: "var(--sds-clr-red-10)" }}>
						{error ?? "IP bulunamadı."}
					</p>
					<Link to="/my-ips">
						<Button variant="secondary" size="sm">
							Geri Dön
						</Button>
					</Link>
				</Card>
			</div>
		)
	}

	return (
		<div className={styles.IPDetail}>
			{/* Header */}
			<div className={styles.header}>
				<Link to="/my-ips">
					<Button variant="tertiary" size="sm">
						<Icon.ArrowLeft size="sm" />
					</Button>
				</Link>
				<h1>{record.title}</h1>
				<span className={styles.badge}>{IP_TYPE_LABELS[record.ip_type]}</span>
				{record.is_licensed && (
					<span className={`${styles.badge} ${styles.badgeLicensed}`}>
						Lisanslı
					</span>
				)}
			</div>

			{/* Core info */}
			<Card>
				<div className={styles.infoGrid}>
					<div className={styles.infoItem}>
						<label>IP ID</label>
						<p>#{record.id}</p>
					</div>
					<div className={styles.infoItem}>
						<label>Kayıt Tarihi</label>
						<p>{formatTimestamp(record.registered_at)}</p>
					</div>
					<div className={styles.infoItem}>
						<label>Sahip</label>
						<p title={record.owner}>{shortenAddress(record.owner, 10, 6)}</p>
					</div>
					<div className={styles.infoItem}>
						<label>Tür</label>
						<p>{IP_TYPE_LABELS[record.ip_type]}</p>
					</div>
				</div>

				{record.description && (
					<div className={styles.infoItem} style={{ marginBottom: "1rem" }}>
						<label>Açıklama</label>
						<p>{record.description}</p>
					</div>
				)}

				{record.github_repo && (
					<a
						className={styles.githubLink}
						href={record.github_repo}
						target="_blank"
						rel="noreferrer"
					>
						<Icon.GitPullRequest size="sm" />
						{record.github_repo}
					</a>
				)}

				<div style={{ marginTop: "1rem" }}>
					<label
						style={{
							fontSize: "0.75rem",
							fontWeight: 700,
							textTransform: "uppercase",
							letterSpacing: "0.05em",
							color: "var(--sds-clr-gray-07)",
							display: "block",
							marginBottom: "0.4rem",
						}}
					>
						SHA-256 Hash (Zincir Kanıtı)
					</label>
					<div className={styles.hash}>{record.file_hash}</div>
				</div>
			</Card>

			{/* License grant (only owner) */}
			{isOwner && (
				<Card>
					<h2 className={styles.sectionTitle}>
						<Icon.Key01 size="md" />
						Lisans Ver
					</h2>
					<form
						className={styles.licenseForm}
						onSubmit={(e) => void handleGrantLicense(e)}
					>
						<input
							type="text"
							value={licensee}
							onChange={(e) => setLicensee(e.target.value)}
							placeholder="Lisans verilecek Stellar adresi (G…)"
							required
						/>
						<select
							value={licenseType}
							onChange={(e) => setLicenseType(e.target.value as LicenseType)}
						>
							{(Object.keys(LICENSE_TYPE_LABELS) as LicenseType[]).map((t) => (
								<option key={t} value={t}>
									{LICENSE_TYPE_LABELS[t]} — {LICENSE_TYPE_DESCRIPTIONS[t]}
								</option>
							))}
						</select>
						{grantError && (
							<div className={styles.errorMsg}>{grantError}</div>
						)}
						{grantSuccess && (
							<p style={{ color: "var(--sds-clr-green-10)" }}>
								Lisans başarıyla verildi!
							</p>
						)}
						<Button
							type="submit"
							variant="primary"
							size="md"
							disabled={grantLoading}
						>
							{grantLoading ? "İşleniyor…" : "Lisans Ver"}
						</Button>
					</form>
				</Card>
			)}

			{/* License check */}
			<Card>
				<h2 className={styles.sectionTitle}>
					<Icon.SearchMd size="md" />
					Lisans Sorgula
				</h2>
				<div style={{ display: "flex", gap: "0.75rem" }}>
					<input
						className={styles.licenseForm}
						style={{ flex: 1 }}
						type="text"
						value={checkAddr}
						onChange={(e) => setCheckAddr(e.target.value)}
						placeholder="Sorgulanacak Stellar adresi (G…)"
					/>
					<Button
						variant="secondary"
						size="md"
						onClick={() => void handleCheckLicense()}
						disabled={checkLoading || !checkAddr}
					>
						Sorgula
					</Button>
				</div>
				{checkedLicense && (
					<p style={{ marginTop: "0.8rem", fontSize: "0.9rem" }}>
						{checkedLicense}
					</p>
				)}
				{!isOwner && (
					<p className={styles.notOwner} style={{ marginTop: "0.8rem" }}>
						Bu IP&apos;nin sahibi değilsiniz — yalnızca sorgulama yapabilirsiniz.
					</p>
				)}
			</Card>
		</div>
	)
}

export default IPDetail
