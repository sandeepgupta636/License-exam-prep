import styles from "./admin-portal.module.css";

export default function AdminLoading() {
  return (
    <div className={styles.loading} role="status">
      Loading administrator data...
    </div>
  );
}
