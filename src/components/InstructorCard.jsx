export default function InstructorCard({ instructor }) {
    if (!instructor) return null;

    return (
        <div className="instructor-card">
            <div className="instructor-image-wrapper">
                {instructor.imageUrl ? (
                    <img src={instructor.imageUrl} alt={instructor.name} className="instructor-image" />
                ) : (
                    <div className="instructor-image-placeholder">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                        </svg>
                    </div>
                )}
            </div>
            <div className="instructor-info">
                <h4 className="instructor-name">{instructor.name}</h4>
                {instructor.title && <p className="instructor-title">{instructor.title}</p>}
                {instructor.bio && <p className="instructor-bio">{instructor.bio}</p>}
                {instructor.email && (
                    <a href={`mailto:${instructor.email}`} className="instructor-email">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                            <polyline points="22,6 12,13 2,6" />
                        </svg>
                        {instructor.email}
                    </a>
                )}
            </div>
        </div>
    );
}
