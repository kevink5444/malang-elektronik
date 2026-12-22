<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    /**
     * Display a paginated list of users.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', 'string', 'exists:roles,slug'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = User::query()
            ->with('role')
            ->latest();

        if (!empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($builder) use ($search) {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if (!empty($validated['role'])) {
            $query->whereHas('role', function ($builder) use ($validated) {
                $builder->where('slug', $validated['role']);
            });
        }

        $users = $query->paginate(
            $validated['per_page'] ?? 10
        );

        return response()->json([
            'success' => true,
            'message' => 'Daftar pengguna berhasil diambil.',
            'data' => [
                'users' => $users->getCollection()
                    ->map(fn (User $user) => $this->userData($user)),
                'pagination' => [
                    'current_page' => $users->currentPage(),
                    'last_page' => $users->lastPage(),
                    'per_page' => $users->perPage(),
                    'total' => $users->total(),
                ],
            ],
        ]);
    }

    /**
     * Store a newly created user.
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $role = Role::findOrFail($validated['role_id']);

        if (
            $role->slug === 'super-admin'
            && $request->user()->role?->slug !== 'super-admin'
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Anda tidak dapat memberikan role Super Admin.',
            ], 403);
        }

        $user = DB::transaction(function () use ($validated, $role) {
            $user = new User([
                'name' => $validated['name'],
                'email' => strtolower($validated['email']),
                'password' => $validated['password'],
            ]);

            $user->role()->associate($role);
            $user->save();

            return $user->load('role');
        });

        return response()->json([
            'success' => true,
            'message' => 'Pengguna berhasil ditambahkan.',
            'data' => [
                'user' => $this->userData($user),
            ],
        ], 201);
    }

    /**
     * Display the specified user.
     */
    public function show(User $user): JsonResponse
    {
        $user->load('role');

        return response()->json([
            'success' => true,
            'message' => 'Detail pengguna berhasil diambil.',
            'data' => [
                'user' => $this->userData($user),
            ],
        ]);
    }

    /**
     * Update the specified user.
     */
    public function update(
        UpdateUserRequest $request,
        User $user
    ): JsonResponse {
        $validated = $request->validated();

        if ($user->role?->slug === 'super-admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akun Super Admin tidak dapat diubah melalui modul ini.',
            ], 403);
        }

        $role = null;

        if (array_key_exists('role_id', $validated)) {
            $role = Role::findOrFail($validated['role_id']);

            if (
                $role->slug === 'super-admin'
                && $request->user()->role?->slug !== 'super-admin'
            ) {
                return response()->json([
                    'success' => false,
                    'message' => 'Anda tidak dapat memberikan role Super Admin.',
                ], 403);
            }
        }

        DB::transaction(function () use ($validated, $user, $role) {
            if (array_key_exists('name', $validated)) {
                $user->name = $validated['name'];
            }

            if (array_key_exists('email', $validated)) {
                $user->email = strtolower($validated['email']);
            }

            if (!empty($validated['password'])) {
                $user->password = $validated['password'];
            }

            if ($role) {
                $user->role()->associate($role);
            }

            $user->save();
        });

        $user->refresh()->load('role');

        return response()->json([
            'success' => true,
            'message' => 'Data pengguna berhasil diperbarui.',
            'data' => [
                'user' => $this->userData($user),
            ],
        ]);
    }

    /**
     * Delete the specified user.
     */
    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($request->user()->id === $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Anda tidak dapat menghapus akun sendiri.',
            ], 403);
        }

        if ($user->role?->slug === 'super-admin') {
            return response()->json([
                'success' => false,
                'message' => 'Akun Super Admin tidak dapat dihapus.',
            ], 403);
        }

        $user->delete();

        return response()->json([
            'success' => true,
            'message' => 'Pengguna berhasil dihapus.',
        ]);
    }

    /**
     * Format safe user information.
     */
    private function userData(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role_id' => $user->role_id,
            'role' => $user->role?->slug,
            'role_name' => $user->role?->name,
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ];
    }
}