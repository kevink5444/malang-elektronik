
<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\Admin\CustomerController;
use App\Http\Controllers\Api\Admin\AnalyticsController;
use App\Http\Controllers\Api\Admin\InventoryController;
use App\Http\Controllers\Api\Admin\RoleController;
use App\Http\Controllers\Api\Admin\PermissionController;
use App\Http\Controllers\Api\Admin\UserPermissionController;
use App\Http\Controllers\Api\Admin\CategoryController;
use App\Http\Controllers\Api\Admin\ProductController;
use App\Http\Controllers\Api\Admin\ProductEditLockController;
use App\Http\Controllers\Api\Admin\StoreSettingController as AdminStoreSettingController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Admin\OrderController;
use App\Http\Controllers\Api\Customer\CheckoutController;
use App\Http\Controllers\Api\Storefront\ProductController as StorefrontProductController;
use App\Http\Controllers\Api\Storefront\CategoryController as StorefrontCategoryController;
use App\Http\Controllers\Api\Storefront\StoreSettingController as StorefrontStoreSettingController;
/*
|--------------------------------------------------------------------------
| API Status
|--------------------------------------------------------------------------
*/

Route::get('/status', function () {
    return response()->json([
        'success' => true,
        'message' => 'MalangElektronik API is running.',
        'application' => config('app.name'),
        'version' => app()->version(),
    ]);
});
/*
|--------------------------------------------------------------------------
| Public Storefront Routes
|--------------------------------------------------------------------------
*/

Route::prefix('storefront')->group(function () {
    Route::get('/products', [
        StorefrontProductController::class,
        'index',
    ]);

    Route::get('/products/{slug}', [
        StorefrontProductController::class,
        'show',
    ]);

    Route::get('/products/{slug}/maintenance-status', [
        StorefrontProductController::class,
        'maintenanceStatus',
    ]);

    Route::get('/categories', [
        StorefrontCategoryController::class,
        'index',
    ]);

    Route::get('/settings', [StorefrontStoreSettingController::class, 'show']);
});
/*
|--------------------------------------------------------------------------
| Authentication Routes
|--------------------------------------------------------------------------
*/

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])
        ->middleware('throttle:5,1');

    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
    });
});

/*
|--------------------------------------------------------------------------
| Admin Routes
|--------------------------------------------------------------------------
*/

Route::prefix('admin')
    ->middleware([
        'auth:sanctum',
        'role:super-admin,admin',
    ])
    ->group(function () {

        /*
        |--------------------------------------------------------------------------
        | Dashboard & Sales Reports
        |--------------------------------------------------------------------------
        */

        Route::prefix('reports')->group(function () {
            Route::get('/dashboard', [AnalyticsController::class, 'dashboard'])
                ->middleware('permission:dashboard.view');

            Route::get('/sales', [AnalyticsController::class, 'sales'])
                ->middleware('permission:reports.view');

            Route::get('/sales/export', [AnalyticsController::class, 'export'])
                ->middleware('permission:reports.export');
        });

        /* Store Settings */
        Route::get('/settings', [AdminStoreSettingController::class, 'show'])
            ->middleware('permission:settings.view');
        Route::put('/settings', [AdminStoreSettingController::class, 'update'])
            ->middleware('permission:settings.manage');

        /*
        |--------------------------------------------------------------------------
        | Category Management
        |--------------------------------------------------------------------------
        */

        Route::prefix('categories')->group(function () {
            Route::get('/', [CategoryController::class, 'index'])
                ->middleware('permission:categories.view');

            Route::post('/', [CategoryController::class, 'store'])
                ->middleware('permission:categories.create');

            Route::get('/{category}', [CategoryController::class, 'show'])
                ->whereNumber('category')
                ->middleware('permission:categories.view');

            Route::put('/{category}', [CategoryController::class, 'update'])
                ->whereNumber('category')
                ->middleware('permission:categories.update');

            Route::delete('/{category}', [CategoryController::class, 'destroy'])
                ->whereNumber('category')
                ->middleware('permission:categories.delete');
        });

        /*
        |--------------------------------------------------------------------------
        | Product Management
        |--------------------------------------------------------------------------
        */

        Route::prefix('products')->group(function () {
            Route::post('/{product}/maintenance-lock', [ProductEditLockController::class, 'acquire'])
                ->whereNumber('product')
                ->middleware('permission:products.update');

            Route::patch('/{product}/maintenance-lock', [ProductEditLockController::class, 'heartbeat'])
                ->whereNumber('product')
                ->middleware('permission:products.update');

            Route::delete('/{product}/maintenance-lock', [ProductEditLockController::class, 'release'])
                ->whereNumber('product')
                ->middleware('permission:products.update');

            Route::get('/', [ProductController::class, 'index'])
                ->middleware('permission:products.view');

            Route::post('/', [ProductController::class, 'store'])
                ->middleware('permission:products.create');

            Route::get('/{product}', [ProductController::class, 'show'])
                ->whereNumber('product')
                ->middleware('permission:products.view');

            Route::put('/{product}', [ProductController::class, 'update'])
                ->whereNumber('product')
                ->middleware('permission:products.update');

            Route::delete('/{product}', [ProductController::class, 'destroy'])
                ->whereNumber('product')
                ->middleware('permission:products.delete');

            Route::delete('/{product}/images/{image}', [
                ProductController::class,
                'destroyImage',
            ])
                ->whereNumber('product')
                ->whereNumber('image')
                ->middleware('permission:products.update');
        });

        /*
        |--------------------------------------------------------------------------
        | Inventory Management
        |--------------------------------------------------------------------------
        */
        Route::prefix('inventory')->group(function () {
            Route::get('/', [InventoryController::class, 'index'])
                ->middleware('permission:inventory.view');
            Route::post('/adjust', [InventoryController::class, 'adjust'])
                ->middleware('permission:inventory.adjust');
        });

        /*
        |--------------------------------------------------------------------------
        | Order Management
        |--------------------------------------------------------------------------
        */

        Route::prefix('orders')->group(function () {
            Route::get('/', [OrderController::class, 'index'])
                ->middleware('permission:orders.view');

            Route::get('/{order}', [OrderController::class, 'show'])
                ->whereNumber('order')
                ->middleware('permission:orders.view');

            Route::put('/{order}', [OrderController::class, 'update'])
                ->whereNumber('order')
                ->middleware('permission:orders.update');
        });


        /*
        |--------------------------------------------------------------------------
        | Customer Management
        |--------------------------------------------------------------------------
        */

        Route::prefix('customers')->group(function () {
            Route::get('/', [CustomerController::class, 'index'])
                ->middleware('permission:customers.view');

            Route::get('/export', [CustomerController::class, 'export'])
                ->middleware('permission:customers.view');

            Route::get('/{customer}', [CustomerController::class, 'show'])
                ->whereNumber('customer')
                ->middleware('permission:customers.view');
        });

        /*
        |--------------------------------------------------------------------------
        | User Management
        |--------------------------------------------------------------------------
        */

        Route::prefix('users')->group(function () {
            Route::get('/', [UserController::class, 'index'])
                ->middleware('permission:users.view');

            Route::post('/', [UserController::class, 'store'])
                ->middleware('permission:users.create');

            Route::get('/{user}', [UserController::class, 'show'])
                ->whereNumber('user')
                ->middleware('permission:users.view');

            Route::put('/{user}', [UserController::class, 'update'])
                ->whereNumber('user')
                ->middleware('permission:users.update');

            Route::delete('/{user}', [UserController::class, 'destroy'])
                ->whereNumber('user')
                ->middleware('permission:users.delete');

            /*
            | User-specific Permission
            */

            Route::get('/{user}/permissions', [
                UserPermissionController::class,
                'index',
            ])
                ->whereNumber('user')
                ->middleware('permission:user_permissions.manage');

            Route::put('/{user}/permissions', [
                UserPermissionController::class,
                'sync',
            ])
                ->whereNumber('user')
                ->middleware('permission:user_permissions.manage');

            Route::delete('/{user}/permissions', [
                UserPermissionController::class,
                'reset',
            ])
                ->whereNumber('user')
                ->middleware('permission:user_permissions.manage');
        });

        /*
        |--------------------------------------------------------------------------
        | Role Management
        |--------------------------------------------------------------------------
        */

        Route::prefix('roles')->group(function () {
            Route::get('/', [RoleController::class, 'index'])
                ->middleware('permission:roles.view');

            Route::post('/', [RoleController::class, 'store'])
                ->middleware('permission:roles.manage');

            Route::get('/{role}', [RoleController::class, 'show'])
                ->whereNumber('role')
                ->middleware('permission:roles.view');

            Route::put('/{role}', [RoleController::class, 'update'])
                ->whereNumber('role')
                ->middleware('permission:roles.manage');

            Route::delete('/{role}', [RoleController::class, 'destroy'])
                ->whereNumber('role')
                ->middleware('permission:roles.manage');

            Route::put('/{role}/permissions', [
                RoleController::class,
                'syncPermissions',
            ])
                ->whereNumber('role')
                ->middleware('permission:roles.manage');
        });

        /*
        |--------------------------------------------------------------------------
        | Permission Catalog
        |--------------------------------------------------------------------------
        */

        Route::get('/permissions', [
            PermissionController::class,
            'index',
        ])->middleware('permission:permissions.view');

        Route::get('/permissions/{permission}', [
            PermissionController::class,
            'show',
        ])
            ->whereNumber('permission')
            ->middleware('permission:permissions.view');
    });

       
/*
|--------------------------------------------------------------------------
| Customer Checkout & Orders
|--------------------------------------------------------------------------
*/

Route::middleware([
    'auth:sanctum',
    'role:customer',
])->prefix('customer/orders')->group(function () {
    Route::get('/', [CheckoutController::class, 'index']);

    Route::post('/', [CheckoutController::class, 'store'])
        ->middleware('throttle:10,1');

    Route::get('/{order}', [CheckoutController::class, 'show'])
        ->whereNumber('order');

    Route::post('/{order}/cancel', [CheckoutController::class, 'cancel'])
        ->whereNumber('order');
});