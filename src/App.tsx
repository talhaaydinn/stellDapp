import { Button, Icon, Layout } from "@stellar/design-system"
import { Routes, Route, Outlet, NavLink } from "react-router-dom"
import styles from "./App.module.css"
import ConnectAccount from "./components/ConnectAccount"
import { labPrefix } from "./contracts/util"
import Debug from "./pages/Debug"
import Home from "./pages/Home"
import RegisterIP from "./pages/RegisterIP"
import MyIPs from "./pages/MyIPs"
import IPDetail from "./pages/IPDetail"

function App() {
	return (
		<Routes>
			<Route element={<AppLayout />}>
				<Route path="/" element={<Home />} />
				<Route path="/register" element={<RegisterIP />} />
				<Route path="/my-ips" element={<MyIPs />} />
				<Route path="/ip/:id" element={<IPDetail />} />
				<Route path="/debug" element={<Debug />} />
				<Route path="/debug/:contractName" element={<Debug />} />
			</Route>
		</Routes>
	)
}

const AppLayout: React.FC = () => (
	<div className={styles.AppLayout}>
		<Layout.Header
			projectId="IPRegistry"
			projectTitle="Stellar IP Registry"
			hasThemeSwitch={true}
			contentCenter={
				<>
					<NavLink to="/register">
						{({ isActive }) => (
							<Button variant="tertiary" size="md" disabled={isActive}>
								<Icon.Shield03 size="md" />
								IP Kaydet
							</Button>
						)}
					</NavLink>
					<NavLink to="/my-ips">
						{({ isActive }) => (
							<Button variant="tertiary" size="md" disabled={isActive}>
								<Icon.File06 size="md" />
								IP&apos;lerim
							</Button>
						)}
					</NavLink>
					<NavLink to="/debug">
						{({ isActive }) => (
							<Button variant="tertiary" size="md" disabled={isActive}>
								<Icon.Code02 size="md" />
								Kontrat
							</Button>
						)}
					</NavLink>
					<NavLink to={labPrefix()}>
						<Button variant="tertiary" size="md">
							<Icon.SearchMd size="md" />
							İşlemler
						</Button>
					</NavLink>
				</>
			}
			contentRight={<ConnectAccount />}
		/>

		<main>
			<Layout.Content>
				<Layout.Inset>
					<Outlet />
				</Layout.Inset>
			</Layout.Content>
		</main>

		<Layout.Footer>
			<nav>
				<a
					href="https://github.com/theahaco/scaffold-stellar"
					className="Link Link--secondary"
					target="_blank"
					rel="noreferrer"
				>
					<Icon.GitPullRequest size="sm" /> GitHub
				</a>
				<a
					href="https://developers.stellar.org/docs/build/smart-contracts"
					className="Link Link--secondary"
					target="_blank"
					rel="noreferrer"
				>
					<Icon.BookOpen01 size="sm" /> Soroban Docs
				</a>
				<a
					href="https://stellar.expert"
					className="Link Link--secondary"
					target="_blank"
					rel="noreferrer"
				>
					<Icon.SearchMd size="sm" /> Stellar Expert
				</a>
			</nav>
		</Layout.Footer>
	</div>
)

export default App
