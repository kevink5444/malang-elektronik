<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UserPermissionController extends Controller
{
    /**
     * Display user's direct permission overrides.
     */
    public function index(User $user): JsonResponse
    {
        if ($user->role?->slug === 'super-admin') {
            return response()->json([
                'success' => false,
                'message' => 'Permission Super Admin tidak dapat diubah.',
            ], 403);
        }

        $permissions = $user->directPermissions()
            ->orderBy('group')
            ->orderBy('name')
            ->get()
            ->map(fn (Permission $permission) => [
                'id' => $permission->id,
                'name' => $permission->name,
                'group' => $permission->group,
                'description' => $permission->description,
                'is_granted' => (bool) $permission->pivot->is_granted,
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Permission khusus pengguna berhasil diambil.',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role?->slug,
                    'role_name' => $user->role?->name,
                ],
                'permissions' => $permissions,
            ],
        ]);
    }

    /**
     * Synchronize direct permission overrides.
     *
     * is_granted = true  : grant permission
     * is_granted = false : revoke permission
     */
    public function sync(Request $request, User $user): JsonResponse
    {
        if ($user->role?->slug === 'super-admin') {
            return response()->json([
                'success' => false,
                'message' => 'Permission Super Admin tidak dapat diubah.',
            ], 403);
        }

        $validated = $request->validate([
            'permissions' => ['required', 'array'],
            'permissions.*.permission_id' => [
                'required',
                'integer',
                'distinct',
                'exists:permissions,id',
            ],
            'permissions.*.is_granted' => [
                'required',
                'boolean',
            ],
        ]);

        DB::transaction(function () use ($user, $validated) {
            $syncData = [];

            foreach ($validated['permissions'] as $item) {
                $syncData[$item['permission_id']] = [
                    'is_granted' => $item['is_granted'],
                ];
            }

            $user->directPermissions()->sync($syncData);
        });

        $permissions = $user->directPermissions()
            ->orderBy('group')
            ->orderBy('name')
            ->get()
            ->map(fn (Permission $permission) => [
                'id' => $permission->id,
                'name' => $permission->name,
                'group' => $permission->group,
                'description' => $permission->description,
                'is_granted' => (bool) $permission->pivot->is_granted,
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Permission khusus pengguna berhasil diperbarui.',
            'data' => [
                'user_id' => $user->id,
                'permissions' => $permissions,
            ],
        ]);
    }

    /**
     * Remove all direct permission overrides.
     */
    public function reset(User $user): JsonResponse
    {
        if ($user->role?->slug === 'super-admin') {
            return response()->json([
                'success' => false,
                'message' => 'Permission Super Admin tidak dapat diubah.',
            ], 403);
        }

        $user->directPermissions()->detach();

        return response()->json([
            'success' => true,
            'message' => 'Permission khusus pengguna berhasil direset ke pengaturan role.',
        ]);
    }
}
