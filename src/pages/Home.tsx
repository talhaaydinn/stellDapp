import { Button, Card, Icon } from "@stellar/design-system"
import React from "react"
import { Link } from "react-router-dom"
import styles from "./Home.module.css"

const Home: React.FC = () => (
	<div className={styles.Home}>
		{/* Hero */}
		<div>
			<h1>Web3 Fikri Mülkiyet Kaydı</h1>
			<p>
				Stellar ağı üzerinde dijital eserlerinizin SHA-256 hash&apos;ini zincire
				kaydedin. Değiştirilemez zaman damgası ile sahipliğinizi kanıtlayın;
				lisans verin, takip edin.
			</p>
			<div style={{ display: "flex", gap: "1rem", justifyContent: "center", marginTop: "1.5rem" }}>
				<Link to="/register">
					<Button variant="primary" size="lg">
						<Icon.Shield03 size="md" />
						IP Kaydet
					</Button>
				</Link>
				<Link to="/my-ips">
					<Button variant="secondary" size="lg">
						<Icon.File06 size="md" />
						IP&apos;lerim
					</Button>
				</Link>
			</div>
		</div>

		{/* How it works */}
		<Card>
			<h2>
				<Icon.Zap size="lg" />
				Nasıl Çalışır?
			</h2>
			<ol>
				<li>
					<strong>Dosya yükleyin</strong> — kod, tasarım, içerik ya da herhangi
					bir dijital dosya. Dosya asla ağa gönderilmez.
				</li>
				<li>
					<strong>Hash hesaplanır</strong> — tarayıcınız SHA-256 özeti üretir.
				</li>
				<li>
					<strong>Zincire yazılır</strong> — hash, Soroban akıllı kontratı
					aracılığıyla Stellar&apos;a işlenir; değiştirilemez zaman damgası
					oluşur.
				</li>
				<li>
					<strong>Lisanslama</strong> — IP detay sayfasından istediğiniz adrese
					ViewOnly / Personal / OpenSource / Commercial lisans verebilirsiniz.
				</li>
			</ol>
			<nav>
				<Link to="/register">
					<Button variant="tertiary" size="md">
						Hemen Başlayın
						<Icon.ArrowRight size="md" />
					</Button>
				</Link>
				<a
					href="https://developers.stellar.org/docs/build/smart-contracts"
					target="_blank"
					rel="noreferrer"
				>
					<Button variant="tertiary" size="md">
						Soroban Dokümantasyonu
						<Icon.ArrowUpRight size="md" />
					</Button>
				</a>
			</nav>
		</Card>

		{/* Feature cards */}
		<section>
			<Card>
				<Icon.Shield03 size="lg" />
				<p>
					<strong>Değiştirilemez Kanıt</strong>
					<br />
					Stellar&apos;a yazılan hash hiçbir zaman silinemez ya da
					değiştirilemez.
				</p>
			</Card>
			<Card>
				<Icon.Key01 size="lg" />
				<p>
					<strong>Lisans Yönetimi</strong>
					<br />
					İstediğiniz adrese, istediğiniz lisans türüyle erişim verin ya da
					iptal edin.
				</p>
			</Card>
			<Card>
				<Icon.GitPullRequest size="lg" />
				<p>
					<strong>GitHub Entegrasyonu</strong>
					<br />
					Repo URL&apos;nizi ekleyerek açık kaynak projelerinizi zincirle
					ilişkilendirin.
				</p>
			</Card>
		</section>

		{/* Deploy note */}
		<Card>
			<h2>
				<Icon.Code02 size="lg" />
				Kontratı Dağıtın
			</h2>
			<p>
				IP Registry Soroban kontratını yerel ağınıza dağıtmak için:
			</p>
			<pre
				style={{
					background: "var(--sds-clr-gray-02)",
					padding: "1rem",
					borderRadius: "8px",
					fontSize: "0.8rem",
					overflowX: "auto",
				}}
			>
				{`stellar contract build
stellar contract deploy \\
  --wasm target/wasm32-unknown-unknown/release/ip_registry.wasm \\
  --source alice --network testnet`}
			</pre>
			<p style={{ fontSize: "0.85rem", color: "var(--sds-clr-gray-07)" }}>
				Dağıtım sonrası kontrat ID&apos;sini{" "}
				<code>VITE_IP_REGISTRY_CONTRACT_ID</code> olarak <code>.env</code>{" "}
				dosyasına ekleyin.
			</p>
			<Link to="/debug">
				<Button variant="tertiary" size="md">
					<Icon.Code02 size="sm" />
					Kontrat Explorer
				</Button>
			</Link>
		</Card>
	</div>
)

export default Home
