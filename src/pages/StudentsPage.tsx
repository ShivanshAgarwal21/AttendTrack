import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ArrowUpDown
} from 'lucide-react';
import { Student } from '../types.js';
import { useToast } from '../components/Toast.js';
import { ConfirmModal } from '../components/ConfirmModal.js';
import { useAuth } from '../context/AuthContext.js';

interface StudentsPageProps {
  onViewStudentProfile?: (student: Student) => void;
  externalSearchQuery?: string;
}

export const StudentsPage: React.FC<StudentsPageProps> = ({
  onViewStudentProfile,
  externalSearchQuery = ''
}) => {
  const { session } = useAuth();
  const { showToast } = useToast();

  const [students, setStudents] = useState<Student[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery);
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [selectedSection, setSelectedSection] = useState('ALL');
  const [selectedGender, setSelectedGender] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [sortBy, setSortBy] = useState('rollNumber');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    studentId: '',
    rollNumber: '',
    fullName: '',
    class: 'Class 1',
    section: 'A',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    mobileNumber: '',
    parentName: '',
    parentPhone: '',
    address: '',
    photo: ''
  });
  const [formError, setFormError] = useState('');

  // Delete Confirmation Modal
  const [deleteCandidate, setDeleteCandidate] = useState<Student | null>(null);

  useEffect(() => {
    if (externalSearchQuery !== undefined) {
      setSearchQuery(externalSearchQuery);
    }
  }, [externalSearchQuery]);

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams({
        q: searchQuery,
        classVal: selectedClass,
        sectionVal: selectedSection,
        genderVal: selectedGender,
        page: String(page),
        limit: String(limit),
        sortBy,
        sortOrder
      });

      const res = await fetch(`/api/students?${queryParams.toString()}`);
      const data = await res.json();

      if (data.success) {
        setStudents(data.students || []);
        setTotalStudents(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      showToast('Failed to fetch students data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [searchQuery, selectedClass, selectedSection, selectedGender, page, limit, sortBy, sortOrder]);

  const handleOpenAddModal = () => {
    setEditingStudent(null);
    setFormData({
      studentId: `STU${Math.floor(1000 + Math.random() * 9000)}`,
      rollNumber: '1',
      fullName: '',
      class: selectedClass !== 'ALL' ? selectedClass : 'Class 1',
      section: selectedSection !== 'ALL' ? selectedSection : 'A',
      gender: 'Male',
      mobileNumber: '',
      parentName: '',
      parentPhone: '',
      address: '',
      photo: ''
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      studentId: student.studentId,
      rollNumber: String(student.rollNumber),
      fullName: student.fullName,
      class: student.class,
      section: student.section,
      gender: student.gender,
      mobileNumber: student.mobileNumber,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      address: student.address,
      photo: student.photo || ''
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.studentId || !formData.rollNumber || !formData.fullName || !formData.class || !formData.section) {
      setFormError('Please fill in all mandatory fields (Student ID, Roll Number, Full Name, Class, and Section).');
      return;
    }

    try {
      const url = editingStudent ? `/api/students/${editingStudent.id}` : '/api/students';
      const method = editingStudent ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await res.json();

      if (!data.success) {
        setFormError(data.message || 'Operation failed');
        return;
      }

      showToast(
        editingStudent ? `Student ${formData.fullName} updated!` : `Student ${formData.fullName} added successfully!`,
        'success'
      );

      setIsModalOpen(false);
      fetchStudents();
    } catch (err: any) {
      setFormError('Server connection error.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteCandidate) return;

    try {
      const res = await fetch(`/api/students/${deleteCandidate.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session?.token}`
        }
      });
      const data = await res.json();

      if (data.success) {
        showToast(`Student ${deleteCandidate.fullName} deleted!`, 'success');
        setDeleteCandidate(null);
        fetchStudents();
      } else {
        showToast(data.message || 'Error deleting student', 'error');
      }
    } catch (err) {
      showToast('Error executing delete operation', 'error');
    }
  };

  return (
    <div id="students-page-container" className="p-4 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-600" />
            <span>Student Directory</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage records, search, filter, add, edit, or delete student profiles.
          </p>
        </div>

        <button
          id="add-student-btn"
          onClick={handleOpenAddModal}
          className="px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all"
        >
          <UserPlus className="w-5 h-5" />
          <span>Add New Student</span>
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Live Search */}
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              id="students-live-search-input"
              type="text"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Live search name, roll #, STU ID, mobile..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 text-slate-900 dark:text-slate-100 text-xs font-medium outline-none transition-all placeholder:text-slate-400"
            />
          </div>

          {/* Class Filter */}
          <div>
            <select
              id="students-class-filter-select"
              value={selectedClass}
              onChange={e => {
                setSelectedClass(e.target.value);
                setPage(1);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 text-slate-900 dark:text-slate-100 text-xs font-semibold outline-none transition-all"
            >
              <option value="ALL">All Classes (Class 1 - 12)</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={`Class ${i + 1}`}>Class {i + 1}</option>
              ))}
            </select>
          </div>

          {/* Section Filter */}
          <div>
            <select
              id="students-section-filter-select"
              value={selectedSection}
              onChange={e => {
                setSelectedSection(e.target.value);
                setPage(1);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 text-slate-900 dark:text-slate-100 text-xs font-semibold outline-none transition-all"
            >
              <option value="ALL">All Sections (A, B, C)</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>

          {/* Gender Filter */}
          <div>
            <select
              id="students-gender-filter-select"
              value={selectedGender}
              onChange={e => {
                setSelectedGender(e.target.value);
                setPage(1);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-blue-500 text-slate-900 dark:text-slate-100 text-xs font-semibold outline-none transition-all"
            >
              <option value="ALL">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
        </div>

        {/* Results summary & limit controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 gap-2">
          <span>
            Showing <strong className="text-slate-900 dark:text-slate-100">{students.length}</strong> of{' '}
            <strong className="text-slate-900 dark:text-slate-100">{totalStudents}</strong> students
          </span>

          <div className="flex items-center gap-3">
            <span className="font-semibold">Per Page:</span>
            {[10, 25, 50, 100].map(val => (
              <button
                key={val}
                id={`limit-btn-${val}`}
                onClick={() => {
                  setLimit(val);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  limit === val
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Student Directory Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 font-medium">
            Loading student records...
          </div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="text-base font-semibold">No students found matching filters.</p>
            <p className="text-xs mt-1">Try clearing search query or changing class filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3.5 px-4">Student ID</th>
                  <th className="py-3.5 px-4">Student Info</th>
                  <th className="py-3.5 px-4">Class & Sec</th>
                  <th className="py-3.5 px-4">Roll #</th>
                  <th className="py-3.5 px-4">Gender</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                {students.map(student => (
                  <tr key={student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                      {student.studentId}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={student.photo || `https://api.dicebear.com/7.x/bottts/svg?seed=${student.studentId}`}
                          alt={student.fullName}
                          className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 object-cover shrink-0"
                        />
                        <div>
                          <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                            {student.fullName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Parent: {student.parentName || 'N/A'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold">
                        {student.class} ({student.section})
                      </span>
                    </td>

                    <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">
                      #{student.rollNumber}
                    </td>

                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-md font-semibold text-[11px] ${
                        student.gender === 'Female'
                          ? 'bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      }`}>
                        {student.gender}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{student.mobileNumber || student.parentPhone || 'N/A'}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          id={`student-profile-btn-${student.studentId}`}
                          onClick={() => onViewStudentProfile && onViewStudentProfile(student)}
                          title="View Profile"
                          className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          id={`student-edit-btn-${student.studentId}`}
                          onClick={() => handleOpenEditModal(student)}
                          title="Edit Student"
                          className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 hover:bg-amber-100 transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          id={`student-delete-btn-${student.studentId}`}
                          onClick={() => setDeleteCandidate(student)}
                          title="Delete Student"
                          className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              Page {page} of {totalPages}
            </span>

            <div className="flex items-center gap-2">
              <button
                id="pagination-prev-btn"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <button
                id="pagination-next-btn"
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 transition-colors flex items-center gap-1"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Student Modal */}
      {isModalOpen && (
        <div id="student-form-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div id="student-form-modal" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {editingStudent ? `Edit Student: ${editingStudent.fullName}` : 'Add New Student Record'}
              </h2>
              <button
                id="student-modal-close-btn"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div id="student-form-error-alert" className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="form-student-id-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Student ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="form-student-id-input"
                    type="text"
                    value={formData.studentId}
                    onChange={e => setFormData({ ...formData, studentId: e.target.value })}
                    required
                    placeholder="e.g. STU1001"
                    className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label htmlFor="form-roll-number-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Roll Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="form-roll-number-input"
                    type="number"
                    min="1"
                    value={formData.rollNumber}
                    onChange={e => setFormData({ ...formData, rollNumber: e.target.value })}
                    required
                    className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="form-full-name-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="form-full-name-input"
                  type="text"
                  value={formData.fullName}
                  onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                  required
                  placeholder="e.g. Aarav Sharma"
                  className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="form-class-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Class <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="form-class-select"
                    value={formData.class}
                    onChange={e => setFormData({ ...formData, class: e.target.value })}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={`Class ${i + 1}`}>Class {i + 1}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="form-section-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Section <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="form-section-select"
                    value={formData.section}
                    onChange={e => setFormData({ ...formData, section: e.target.value })}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="form-gender-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Gender
                  </label>
                  <select
                    id="form-gender-select"
                    value={formData.gender}
                    onChange={e => setFormData({ ...formData, gender: e.target.value as any })}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="form-mobile-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Student Mobile #
                  </label>
                  <input
                    id="form-mobile-input"
                    type="text"
                    value={formData.mobileNumber}
                    onChange={e => setFormData({ ...formData, mobileNumber: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label htmlFor="form-parent-phone-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Parent Phone #
                  </label>
                  <input
                    id="form-parent-phone-input"
                    type="text"
                    value={formData.parentPhone}
                    onChange={e => setFormData({ ...formData, parentPhone: e.target.value })}
                    placeholder="e.g. 9123456789"
                    className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="form-parent-name-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Parent / Guardian Name
                </label>
                <input
                  id="form-parent-name-input"
                  type="text"
                  value={formData.parentName}
                  onChange={e => setFormData({ ...formData, parentName: e.target.value })}
                  placeholder="e.g. Rajesh Sharma"
                  className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label htmlFor="form-address-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Home Address
                </label>
                <textarea
                  id="form-address-input"
                  rows={2}
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Full residence address..."
                  className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  id="student-form-cancel-btn"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  id="student-form-save-btn"
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md shadow-blue-600/20"
                >
                  {editingStudent ? 'Save Changes' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!deleteCandidate}
        title="Delete Student Record?"
        message={`Are you sure you want to delete ${deleteCandidate?.fullName} (${deleteCandidate?.studentId})? All past attendance logs for this student will be permanently removed.`}
        confirmLabel="Delete Permanently"
        variant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteCandidate(null)}
      />
    </div>
  );
};
