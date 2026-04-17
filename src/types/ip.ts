/**
 * IP Registry – shared type definitions mirroring the Soroban contract types.
 */

export type IpType = "Code" | "Design" | "Content" | "Other"
export type LicenseType = "ViewOnly" | "Personal" | "OpenSource" | "Commercial"

export interface IpRecord {
	id: number
	owner: string
	title: string
	description: string
	file_hash: string
	ip_type: IpType
	github_repo: string
	registered_at: number
	is_licensed: boolean
}

export interface LicenseRecord {
	ip_id: number
	licensee: string
	license_type: LicenseType
	granted_at: number
}

export const IP_TYPE_LABELS: Record<IpType, string> = {
	Code: "Kod",
	Design: "Tasarım",
	Content: "İçerik",
	Other: "Diğer",
}

export const LICENSE_TYPE_LABELS: Record<LicenseType, string> = {
	ViewOnly: "Yalnızca Görüntüle",
	Personal: "Kişisel Kullanım",
	OpenSource: "Açık Kaynak",
	Commercial: "Ticari",
}

export const LICENSE_TYPE_DESCRIPTIONS: Record<LicenseType, string> = {
	ViewOnly: "Görüntüleme ve kullanım; değiştirme yok",
	Personal: "Değiştirebilir, yeniden dağıtamaz",
	OpenSource: "Aynı koşullar altında yeniden dağıtabilir",
	Commercial: "Tam ticari haklar",
}
