import { Button, Card, Icon } from "@stellar/design-system"
import React, { useCallback, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useWallet } from "../hooks/useWallet"
import type { IpType } from "../types/ip"
import { IP_TYPE_LABELS } from "../types/ip"
import { registerIp, isContractDeployed } from "../contracts/ip_registry"
import { hashFile } from "../util/ipUtil"
import styles from "./RegisterIP.module.css"

const RegisterIP: React.FC = () => {
	const { address, signTransaction } = useWallet()

	// Form state
	const [title, setTitle] = useState("")
	const [description, setDescription] = useState("")
	const [ipType, setIpType] = useState<IpType>("Code")
	const [githubRepo, setGithubRepo] = useState("")

	// File / hash state
	const [file, setFile] = useState<File | null>(null)
	const [fileHash, setFileHash] = useState<string | null>(null)
	const [isDragging, setIsDragging] = useState(false)
	const inputRef = useRef<HTMLInputElement>(null)

	// Submission state
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [registeredId, setRegisteredId] = useState<number | null>(null)

	// ------------------------------------------------------------------
	// File handling
	// ------------------------------------------------------------------

	const processFile = useCallback(async (f: File) => {
		setFile(f)
		setFileHash(null)
		setError(null)
		const hash = await hashFile(f)
		setFileHash(hash)
	}, [])

	const handleDrop = useCallback(
		(e: React.DragEvent<HTMLDivElement>) => {
			e.preventDefault()
			setIsDragging(false)
			const dropped = e.dataTransfer.files[0]
			if (dropped) void processFile(dropped)
		},
		[processFile],
	)

	const handleFileChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const f = e.target.files?.[0]
			if (f) void processFile(f)
		},
		[processFile],
	)

	// ------------------------------------------------------------------
	// Submission
	// ------------------------------------------------------------------

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!address) {
			setError("Lütfen önce cüzdanınızı bağlayın.")
			return
		}
		if (!fileHash) {
			setError("Lütfen bir dosya seçin.")
			return
		}
		if (!title.trim()) {
			setError("Başlık zorunludur.")
			return
		}
		if (!isContractDeployed()) {
			setError(
				"Kontrat henüz dağıtılmadı. VITE_IP_REGISTRY_CONTRACT_ID ortam değişkenini ayarlayın.",
			)
			return
		}

		setLoading(true)
		setError(null)

		try {
			const ipId = await registerIp({
				ownerAddress: address,
				title: title.trim(),
				description: description.trim(),
				file_hash: fileHash,
				ip_type: ipType,
				github_repo: githubRepo.trim(),
				signTransaction,
			})
			setRegisteredId(ipId)
		} catch (err: unknown) {
			const msg = err instanceof Error ? err.message : String(err)
			setError(msg)
		} finally {
			setLoading(false)
		}
	}

	// ------------------------------------------------------------------
	// Success screen
	// ------------------------------------------------------------------

	if (registeredId !== null) {
		return (
			<div className={styles.RegisterIP}>
				<Card>
					<div className={styles.successBox}>
						<Icon.CheckCircle size="xl" />
						<h3>Fikri Mülkiyet Başarıyla Kaydedildi!</h3>
						<p>IP kimliğiniz:</p>
						<div className={styles.ipId}>#{registeredId}</div>
						<p style={{ marginTop: "1rem", fontSize: "0.85rem" }}>
							SHA-256 hash'iniz Stellar ağına kalıcı olarak işlendi.
							<br />
							Bu hash, içeriğinizin sahipliğini zaman damgasıyla kanıtlar.
						</p>
						<div
							style={{
								marginTop: "1.2rem",
								display: "flex",
								gap: "1rem",
								justifyContent: "center",
							}}
						>
							<Link to="/my-ips">
								<Button variant="primary" size="md">
									IP&apos;lerime Git
								</Button>
							</Link>
							<Button
								variant="secondary"
								size="md"
								onClick={() => {
									setRegisteredId(null)
									setFile(null)
									setFileHash(null)
									setTitle("")
									setDescription("")
									setGithubRepo("")
									setIpType("Code")
								}}
							>
								Yeni Kayıt
							</Button>
						</div>
					</div>
				</Card>
			</div>
		)
	}

	// ------------------------------------------------------------------
	// Main form
	// ------------------------------------------------------------------

	return (
		<div className={styles.RegisterIP}>
			<h1>Fikri Mülkiyeti Kaydet</h1>
			<p className={styles.subtitle}>
				Dosyanızın SHA-256 hash&apos;i Stellar ağına işlenerek değiştirilemez bir
				zaman damgası oluşturulur.
			</p>

			{!address && (
				<Card>
					<p style={{ textAlign: "center", color: "var(--sds-clr-orange-10)" }}>
						<Icon.AlertTriangle size="md" /> Kayıt yapabilmek için lütfen
						cüzdanınızı bağlayın.
					</p>
				</Card>
			)}

			<Card>
				<form className={styles.form} onSubmit={(e) => void handleSubmit(e)}>
					{/* Dropzone */}
					<div className={styles.field}>
						<label>Dosya</label>
						<div
							className={`${styles.dropzone} ${isDragging ? styles.dropzoneActive : ""}`}
							onClick={() => inputRef.current?.click()}
							onDragOver={(e) => {
								e.preventDefault()
								setIsDragging(true)
							}}
							onDragLeave={() => setIsDragging(false)}
							onDrop={handleDrop}
						>
							<Icon.Upload04 size="lg" />
							<p>
								{file
									? file.name
									: "Dosyayı sürükleyin veya tıklayarak seçin"}
							</p>
							{file && (
								<p>
									{(file.size / 1024).toFixed(1)} KB &mdash;{" "}
									{file.type || "bilinmeyen tür"}
								</p>
							)}
						</div>
						<input
							ref={inputRef}
							type="file"
							style={{ display: "none" }}
							onChange={handleFileChange}
						/>
					</div>

					{/* Hash display */}
					{fileHash && (
						<div className={styles.field}>
							<label>SHA-256 Hash (zincire yazılacak)</label>
							<div className={styles.hashBox}>{fileHash}</div>
							<span className={styles.hint}>
								Yalnızca bu hash Stellar&apos;a kaydedilir &mdash; dosya
								içeriği asla ağa gönderilmez.
							</span>
						</div>
					)}

					{/* Title & IP Type */}
					<div className={styles.row}>
						<div className={styles.field}>
							<label>Başlık *</label>
							<input
								type="text"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								placeholder="Eserinizin adı"
								maxLength={120}
								required
							/>
						</div>
						<div className={styles.field}>
							<label>IP Türü</label>
							<select
								value={ipType}
								onChange={(e) => setIpType(e.target.value as IpType)}
							>
								{(Object.keys(IP_TYPE_LABELS) as IpType[]).map((t) => (
									<option key={t} value={t}>
										{IP_TYPE_LABELS[t]}
									</option>
								))}
							</select>
						</div>
					</div>

					{/* Description */}
					<div className={styles.field}>
						<label>Açıklama</label>
						<textarea
							value={description}
							onChange={(e) => setDescription(e.target.value)}
							placeholder="Eserinizi kısaca açıklayın…"
							maxLength={500}
						/>
					</div>

					{/* GitHub Repo */}
					<div className={styles.field}>
						<label>GitHub Repo URL (opsiyonel)</label>
						<input
							type="url"
							value={githubRepo}
							onChange={(e) => setGithubRepo(e.target.value)}
							placeholder="https://github.com/kullanici/repo"
						/>
					</div>

					{/* Error */}
					{error && <div className={styles.errorMsg}>{error}</div>}

					{/* Actions */}
					<div className={styles.actions}>
						<Button
							type="submit"
							variant="primary"
							size="md"
							disabled={loading || !address || !fileHash}
						>
							{loading ? (
								<>
									<Icon.RefreshCw01 size="sm" /> Zincire Yazılıyor…
								</>
							) : (
								<>
									<Icon.Shield03 size="sm" /> Kaydet &amp; Zaman Damgası Al
								</>
							)}
						</Button>
					</div>
				</form>
			</Card>
		</div>
	)
}

export default RegisterIP
