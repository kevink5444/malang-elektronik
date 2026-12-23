<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Support\Str;

class RoleController extends Controller
{
    /**
     * Display all roles.
     */
    public function index(): JsonResponse
    {
        $roles = Role::query()
            ->withCount('users')
            ->withCount('permissions')
            ->orderBy('id')
            ->get()
            ->map(fn (Role $role) => $this->roleData($role));

        return response()->json([
            'success' => true,
            'message' => 'Daftar role berhasil diambil.',
            'data' => [
                'roles' => $roles,
            ],
        ]);
    }

    /**
     * Store a new role.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'min:3',
                'max:100',
            ],
            'slug' => [
                'nullable',
                'string',
                'max:100',
                'alpha_dash',
                'unique:roles,slug',
            ],
            'description' => [
                'nullable',
                'string',
                'max:1000',
            ],
        ]);

        $slug = $validated['slug']
            ?? Str::slug($validated['name']);

        if (Role::where('slug', $slug)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Slug role sudah digunakan.',
            ], 422);
        }

        $role = Role::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'is_system' => false,
        ]);

        $role->loadCount(['users', 'permissions']);

        return response()->json([
            'success' => true,
            'message' => 'Role berhasil ditambahkan.',
            'data' => [
                'role' => $this->roleData($role),
            ],
        ], 201);
    }

    /**
     * Display a specific role.
     */
    public function show(Role $role): JsonResponse
    {
        $role->loadCount(['users', 'permissions'])
            ->load('permissions:id,name,group,description');

        return response()->json([
            'success' => true,
            'message' => 'Detail role berhasil diambil.',
            'data' => [
                'role' => $this->roleData($role),
            ],
        ]);
    }

    /**
     * Update a role.
     */
    public function update(Request $request, Role $role): JsonResponse
    {
        if ($role->is_system) {
            return response()->json([
                'success' => false,
                'message' => 'Role sistem tidak dapat diubah melalui modul ini.',
            ], 403);
        }

        $validated = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'min:3',
                'max:100',
            ],
            'slug' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                'alpha_dash',
                Rule::unique('roles', 'slug')->ignore($role->id),
            ],
            'description' => [
                'sometimes',
                'nullable',
                'string',
                'max:1000',
            ],
        ]);

        $role->fill($validated);
        $role->save();

        $role->loadCount(['users', 'permissions']);

        return response()->json([
            'success' => true,
            'message' => 'Role berhasil diperbarui.',
            'data' => [
                'role' => $this->roleData($role),
            ],
        ]);
    }

    /**
     * Delete a role.
     */
    public function destroy(Role $role): JsonResponse
    {
        if ($role->is_system) {
            return response()->json([
                'success' => false,
                'message' => 'Role sistem tidak dapat dihapus.',
            ], 403);
        }

        if ($role->users()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Role masih digunakan oleh pengguna.',
            ], 422);
        }

        $role->delete();

        return response()->json([
            'success' => true,
            'message' => 'Role berhasil dihapus.',
        ]);
    }

    /**
     * Synchronize permissions for a role.
     */
    public function syncPermissions(
        Request $request,
        Role $role
    ): JsonResponse {
        if ($role->slug === 'super-admin') {
            return response()->json([
                'success' => false,
                'message' => 'Permission Super Admin tidak dapat diubah.',
            ], 403);
        }

        $validated = $request->validate([
            'permissions' => [
                'required',
                'array',
            ],
            'permissions.*' => [
                'required',
                'integer',
                'distinct',
                'exists:permissions,id',
            ],
        ]);

        DB::transaction(function () use ($role, $validated) {
            $role->permissions()->sync(
                $validated['permissions']
            );
        });

        $role->loadCount(['users', 'permissions'])
            ->load('permissions:id,name,group,description');

        return response()->json([
            'success' => true,
            'message' => 'Permission role berhasil diperbarui.',
            'data' => [
                'role' => $this->roleData($role),
            ],
        ]);
    }

    /**
     * Format role response.
     */
    private function roleData(Role $role): array
    {
        $data = [
            'id' => $role->id,
            'name' => $role->name,
            'slug' => $role->slug,
            'description' => $role->description,
            'is_system' => $role->is_system,
            'users_count' => $role->users_count ?? 0,
            'permissions_count' => $role->permissions_count ?? 0,
            'created_at' => $role->created_at,
            'updated_at' => $role->updated_at,
        ];

        if ($role->relationLoaded('permissions')) {
            $data['permissions'] = $role->permissions;
        }

        return $data;
    }
}
